import { isValidSlug } from "./lib/auth";
import { sweepExpiredToilets } from "./lib/expiry";
import { errorJson, json, verifySameOriginMutation, withSecurityHeaders } from "./lib/http";
import {
  handleAccountLogout,
  handleGetMe,
  handleGoogleOAuthCallback,
  handleGoogleOAuthStart,
} from "./routes/oauth";
import { handleToiletPageOg } from "./routes/og";
import { handleDeletePoo, handleDropPoo, handleListPoos } from "./routes/poos";
import {
  handleCreateToilet,
  handleDeleteToilet,
  handleGetMyToilet,
  handleGetToilet,
  handleGetToiletView,
  handleOwnerAuth,
  handleOwnerLogout,
  handleUpdateToilet,
} from "./routes/toilets";

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();
    const isHttps = url.protocol === "https:";
    const isApi = pathname.startsWith("/api/");

    const finalize = (res: Response) => withSecurityHeaders(res, { isHttps, isApi });

    try {
      // Dynamic Open Graph injection for /t/:slug page visits
      const toiletPageMatch = pathname.match(/^\/t\/([a-z0-9]+)\/?$/i);
      if (toiletPageMatch && (method === "GET" || method === "HEAD")) {
        const slug = toiletPageMatch[1].toLowerCase();
        if (isValidSlug(slug)) {
          return finalize(await handleToiletPageOg(request, env, slug));
        }
      }

      if (isApi) {
        const csrfError = verifySameOriginMutation(request);
        if (csrfError) return finalize(csrfError);

        if (pathname === "/api/health" && method === "GET") {
          return finalize(json({ ok: true }));
        }

        // OAuth 2.0 + Session Identity routes
        if (pathname === "/api/me" && method === "GET") {
          return finalize(await handleGetMe(request, env));
        }
        if (pathname === "/api/auth/google/start" && method === "GET") {
          return finalize(await handleGoogleOAuthStart(request, env));
        }
        if (pathname === "/api/auth/google/callback" && method === "GET") {
          return finalize(await handleGoogleOAuthCallback(request, env));
        }
        if (pathname === "/api/auth/logout" && method === "POST") {
          return finalize(await handleAccountLogout(request, env));
        }

        // GET /api/me/toilet (legacy compatibility)
        if (pathname === "/api/me/toilet" && method === "GET") {
          return finalize(await handleGetMyToilet(request, env));
        }

        // POST /api/toilets
        if (pathname === "/api/toilets" && method === "POST") {
          return finalize(await handleCreateToilet(request, env, ctx));
        }

        // /api/toilets/:slug/view (combined toilet + poos single round-trip)
        const viewMatch = pathname.match(/^\/api\/toilets\/([^/]+)\/view$/);
        if (viewMatch) {
          const slug = viewMatch[1].toLowerCase();
          if (!isValidSlug(slug)) return finalize(errorJson(404, "NOT_FOUND", "Toilet not found"));
          if (method === "GET") return finalize(await handleGetToiletView(request, env, ctx, slug));
          return finalize(errorJson(405, "METHOD_NOT_ALLOWED", "Method not allowed"));
        }

        // /api/toilets/:slug
        const toiletMatch = pathname.match(/^\/api\/toilets\/([^/]+)$/);
        if (toiletMatch) {
          const slug = toiletMatch[1].toLowerCase();
          if (!isValidSlug(slug)) return finalize(errorJson(404, "NOT_FOUND", "Toilet not found"));
          if (method === "GET") return finalize(await handleGetToilet(request, env, ctx, slug));
          if (method === "PATCH") return finalize(await handleUpdateToilet(request, env, slug));
          if (method === "DELETE") return finalize(await handleDeleteToilet(request, env, slug));
          return finalize(errorJson(405, "METHOD_NOT_ALLOWED", "Method not allowed"));
        }

        // /api/toilets/:slug/auth
        const authMatch = pathname.match(/^\/api\/toilets\/([^/]+)\/auth$/);
        if (authMatch) {
          const slug = authMatch[1].toLowerCase();
          if (!isValidSlug(slug)) return finalize(errorJson(404, "NOT_FOUND", "Toilet not found"));
          if (method === "POST") return finalize(await handleOwnerAuth(request, env, slug));
          if (method === "DELETE") return finalize(await handleOwnerLogout(request, env, slug));
          return finalize(errorJson(405, "METHOD_NOT_ALLOWED", "Method not allowed"));
        }

        // /api/toilets/:slug/poos
        const poosMatch = pathname.match(/^\/api\/toilets\/([^/]+)\/poos$/);
        if (poosMatch) {
          const slug = poosMatch[1].toLowerCase();
          if (!isValidSlug(slug)) return finalize(errorJson(404, "NOT_FOUND", "Toilet not found"));
          if (method === "GET") return finalize(await handleListPoos(request, env, slug));
          if (method === "POST") return finalize(await handleDropPoo(request, env, slug));
          return finalize(errorJson(405, "METHOD_NOT_ALLOWED", "Method not allowed"));
        }

        // /api/toilets/:slug/poos/:id
        const pooItemMatch = pathname.match(/^\/api\/toilets\/([^/]+)\/poos\/([a-z0-9_-]{4,64})$/i);
        if (pooItemMatch) {
          const slug = pooItemMatch[1].toLowerCase();
          const pooId = pooItemMatch[2];
          if (!isValidSlug(slug)) return finalize(errorJson(404, "NOT_FOUND", "Toilet not found"));
          if (method === "DELETE") return finalize(await handleDeletePoo(request, env, slug, pooId));
          return finalize(errorJson(405, "METHOD_NOT_ALLOWED", "Method not allowed"));
        }

        return finalize(errorJson(404, "NOT_FOUND", "API endpoint not found"));
      }

      return finalize(await env.ASSETS.fetch(request));
    } catch (err) {
      console.error(
        JSON.stringify({
          event: "unhandled_error",
          method,
          pathname,
          error: err instanceof Error ? err.message : String(err),
        }),
      );
      return finalize(errorJson(500, "INTERNAL_ERROR", "Something clogged the pipes. Please try again."));
    }
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(sweepExpiredToilets(env.DB, Date.now()));
  },
} satisfies ExportedHandler<Env>;
