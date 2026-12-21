import { isValidSlug } from "./lib/auth";
import { sweepExpiredToilets } from "./lib/expiry";
import { errorJson } from "./lib/http";
import { handleToiletPageOg } from "./routes/og";
import { handleDeletePoo, handleDropPoo, handleListPoos } from "./routes/poos";
import {
  handleCreateToilet,
  handleDeleteToilet,
  handleGetMyToilet,
  handleGetToilet,
  handleOwnerAuth,
  handleOwnerLogout,
  handleUpdateToilet,
} from "./routes/toilets";

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    try {
      // Dynamic Open Graph injection for /t/:slug page visits
      const toiletPageMatch = pathname.match(/^\/t\/([a-z0-9]+)\/?$/i);
      if (toiletPageMatch && (method === "GET" || method === "HEAD")) {
        const slug = toiletPageMatch[1].toLowerCase();
        if (isValidSlug(slug)) {
          return await handleToiletPageOg(request, env, slug);
        }
      }

      if (pathname.startsWith("/api/")) {
        if (pathname === "/api/health" && method === "GET") {
          return Response.json({ ok: true });
        }

        // GET /api/me/toilet (passwordless device lookup)
        if (pathname === "/api/me/toilet" && method === "GET") {
          return await handleGetMyToilet(request, env);
        }

        // POST /api/toilets
        if (pathname === "/api/toilets" && method === "POST") {
          return await handleCreateToilet(request, env, ctx);
        }

        // /api/toilets/:slug
        const toiletMatch = pathname.match(/^\/api\/toilets\/([^/]+)$/);
        if (toiletMatch) {
          const slug = toiletMatch[1].toLowerCase();
          if (!isValidSlug(slug)) return errorJson(404, "NOT_FOUND", "Toilet not found");
          if (method === "GET") return await handleGetToilet(request, env, ctx, slug);
          if (method === "PATCH") return await handleUpdateToilet(request, env, slug);
          if (method === "DELETE") return await handleDeleteToilet(request, env, slug);
          return errorJson(405, "METHOD_NOT_ALLOWED", "Method not allowed");
        }

        // /api/toilets/:slug/auth
        const authMatch = pathname.match(/^\/api\/toilets\/([^/]+)\/auth$/);
        if (authMatch) {
          const slug = authMatch[1].toLowerCase();
          if (!isValidSlug(slug)) return errorJson(404, "NOT_FOUND", "Toilet not found");
          if (method === "POST") return await handleOwnerAuth(request, env, slug);
          if (method === "DELETE") return await handleOwnerLogout(request, env, slug);
          return errorJson(405, "METHOD_NOT_ALLOWED", "Method not allowed");
        }

        // /api/toilets/:slug/poos
        const poosMatch = pathname.match(/^\/api\/toilets\/([^/]+)\/poos$/);
        if (poosMatch) {
          const slug = poosMatch[1].toLowerCase();
          if (!isValidSlug(slug)) return errorJson(404, "NOT_FOUND", "Toilet not found");
          if (method === "GET") return await handleListPoos(request, env, slug);
          if (method === "POST") return await handleDropPoo(request, env, slug);
          return errorJson(405, "METHOD_NOT_ALLOWED", "Method not allowed");
        }

        // /api/toilets/:slug/poos/:id
        const pooItemMatch = pathname.match(/^\/api\/toilets\/([^/]+)\/poos\/([a-z0-9_-]{4,64})$/i);
        if (pooItemMatch) {
          const slug = pooItemMatch[1].toLowerCase();
          const pooId = pooItemMatch[2];
          if (!isValidSlug(slug)) return errorJson(404, "NOT_FOUND", "Toilet not found");
          if (method === "DELETE") return await handleDeletePoo(request, env, slug, pooId);
          return errorJson(405, "METHOD_NOT_ALLOWED", "Method not allowed");
        }

        return errorJson(404, "NOT_FOUND", "API endpoint not found");
      }

      return await env.ASSETS.fetch(request);
    } catch (err) {
      console.error(
        JSON.stringify({
          event: "unhandled_error",
          method,
          pathname,
          error: err instanceof Error ? err.message : String(err),
        }),
      );
      return errorJson(500, "INTERNAL_ERROR", "Something clogged the pipes. Please try again.");
    }
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(sweepExpiredToilets(env.DB, Date.now()));
  },
} satisfies ExportedHandler<Env>;
