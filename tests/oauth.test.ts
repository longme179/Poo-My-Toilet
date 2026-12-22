import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ApiErrorBody,
  CreateToiletResponse,
  MeResponse,
  ToiletViewResponse,
} from "@shared/types";
import worker from "../worker/index";
import { sha256Base64Url } from "../worker/lib/crypto";

const FULL_SCHEMA_SQL =
  readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0002_auto_expiry.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0003_device_ip_limit.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0004_security_hardening.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0005_oauth_and_shared_wifi.sql", import.meta.url), "utf8");

function createTestDb() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(FULL_SCHEMA_SQL);

  function makeStatement(sql: string, bound: unknown[] = []) {
    return {
      bind(...values: unknown[]) {
        return makeStatement(sql, values);
      },
      async first<T = Record<string, unknown>>() {
        const stmt = sqlite.prepare(sql);
        const row = stmt.get(...(bound as never[])) as T | undefined;
        return row ?? null;
      },
      async all<T = Record<string, unknown>>() {
        const stmt = sqlite.prepare(sql);
        const results = stmt.all(...(bound as never[])) as T[];
        return { results, success: true, meta: {} };
      },
      async run() {
        const stmt = sqlite.prepare(sql);
        const info = stmt.run(...(bound as never[]));
        return { success: true, meta: { changes: Number(info.changes ?? 0) } };
      },
    };
  }

  const d1 = {
    prepare(sql: string) {
      return makeStatement(sql);
    },
    async batch(statements: Array<{ run: () => Promise<unknown> }>) {
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const s of statements) out.push(await s.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (err) {
        sqlite.exec("ROLLBACK");
        throw err;
      }
    },
  };

  return { sqlite, db: d1 as unknown as D1Database };
}

function makeEnv(db: D1Database): Env {
  return {
    DB: db,
    IP_HASH_SECRET: "vitest-oauth-hmac-secret-256bit",
    GOOGLE_CLIENT_ID: "test-google-client-id.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "test-google-client-secret",
    ASSETS: {
      async fetch() {
        return new Response("<html><head><title>Default</title></head><body>SPA</body></html>", {
          headers: { "Content-Type": "text/html" },
        });
      },
    } as unknown as Fetcher,
  };
}

function makeCtx(): ExecutionContext {
  return {
    waitUntil() {},
    passThroughOnException() {},
  } as unknown as ExecutionContext;
}

function getCookiePair(res: Response, name: string): string {
  const cookies = res.headers.getSetCookie?.() ?? [res.headers.get("set-cookie") ?? ""];
  for (const raw of cookies) {
    const pair = raw.split(";")[0]?.trim() ?? "";
    if (pair.startsWith(`${name}=`)) return pair;
  }
  return "";
}

function req(
  path: string,
  options: { method?: string; body?: unknown; ip?: string; cookie?: string } = {},
) {
  const headers = new Headers();
  headers.set("cf-connecting-ip", options.ip ?? "203.0.113.99");
  if (options.cookie) headers.set("cookie", options.cookie);
  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(options.body);
  }
  return new Request(`https://poomytoilet.example${path}`, {
    method: options.method ?? "GET",
    headers,
    body,
  });
}

async function signInWithMockGoogle(
  env: Env,
  ctx: ExecutionContext,
  profile: { sub: string; name: string; picture?: string },
  options: { ip?: string; returnTo?: string } = {},
): Promise<{ sessionCookie: string; redirectLocation: string; capturedVerifier: string; sentChallenge: string }> {
  const startUrl = options.returnTo
    ? `/api/auth/google/start?returnTo=${encodeURIComponent(options.returnTo)}`
    : "/api/auth/google/start";
  const startRes = await worker.fetch(req(startUrl, { ip: options.ip }), env, ctx);
  expect(startRes.status).toBe(302);

  const authRedirect = new URL(startRes.headers.get("location") ?? "");
  const state = authRedirect.searchParams.get("state") ?? "";
  const sentChallenge = authRedirect.searchParams.get("code_challenge") ?? "";
  const stateCookie = getCookiePair(startRes, "pmt_oauth_state");
  expect(stateCookie).toContain("pmt_oauth_state=");

  let capturedVerifier = "";
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const urlStr = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    if (urlStr === "https://oauth2.googleapis.com/token") {
      const form = new URLSearchParams(String(init?.body ?? ""));
      capturedVerifier = form.get("code_verifier") ?? "";
      return new Response(JSON.stringify({ access_token: `tok_${profile.sub}` }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (urlStr === "https://openidconnect.googleapis.com/v1/userinfo") {
      return new Response(
        JSON.stringify({
          sub: profile.sub,
          given_name: profile.name,
          name: profile.name,
          picture: profile.picture ?? "https://lh3.googleusercontent.com/a/avatar",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    throw new Error(`Unexpected external fetch: ${urlStr}`);
  });

  const cbRes = await worker.fetch(
    req(`/api/auth/google/callback?code=authcode_${profile.sub}&state=${encodeURIComponent(state)}`, {
      ip: options.ip,
      cookie: stateCookie,
    }),
    env,
    ctx,
  );
  expect(cbRes.status).toBe(302);
  const sessionCookie = getCookiePair(cbRes, "pmt_session");
  expect(sessionCookie).toContain("pmt_session=");

  return {
    sessionCookie,
    redirectLocation: cbRes.headers.get("location") ?? "",
    capturedVerifier,
    sentChallenge,
  };
}

describe("Google OAuth 2.0 + PKCE & Shared Wi-Fi suite", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("enforces PKCE S256, open-redirect sanitization, state CSRF validation, and logout revocation", async () => {
    const { sqlite, db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();

    // 1. Unauthenticated POST /api/toilets is blocked with 401 AUTH_REQUIRED
    const unauthCreate = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        body: { ownerName: "Anon", bowlStyle: "classic", topper: "duck", backdrop: "subway", unlockMode: "instant" },
      }),
      env,
      ctx,
    );
    expect(unauthCreate.status).toBe(401);
    expect(((await unauthCreate.json()) as ApiErrorBody).code).toBe("AUTH_REQUIRED");

    // 2. Start OAuth with evil open-redirect attempt -> sanitized to "/" and sets HttpOnly PKCE state cookie
    const startRes = await worker.fetch(
      req("/api/auth/google/start?returnTo=//evil.example/phish"),
      env,
      ctx,
    );
    expect(startRes.status).toBe(302);
    const googleUrl = new URL(startRes.headers.get("location") ?? "");
    expect(googleUrl.origin).toBe("https://accounts.google.com");
    expect(googleUrl.searchParams.get("scope")).toBe("openid profile");
    expect(googleUrl.searchParams.get("code_challenge_method")).toBe("S256");
    expect(googleUrl.searchParams.get("code_challenge")?.length).toBeGreaterThan(30);
    const rawStateSetCookie = startRes.headers.get("set-cookie") ?? "";
    expect(rawStateSetCookie).toContain("pmt_oauth_state=");
    expect(rawStateSetCookie).toContain("HttpOnly");
    expect(rawStateSetCookie).toContain("SameSite=Lax");
    expect(rawStateSetCookie).toContain("Secure");

    const stateCookie = getCookiePair(startRes, "pmt_oauth_state");

    // 3. Tampered cookie HMAC rejected cleanly without calling Google
    const tamperedCb = await worker.fetch(
      req(`/api/auth/google/callback?code=abc&state=${googleUrl.searchParams.get("state")}`, {
        cookie: `${stateCookie}tampered`,
      }),
      env,
      ctx,
    );
    expect(tamperedCb.status).toBe(302);
    expect(tamperedCb.headers.get("location")).toBe("/?authError=invalid_state");

    // 4. Mismatched state param rejected cleanly
    const wrongStateCb = await worker.fetch(
      req("/api/auth/google/callback?code=abc&state=wrong_state_value", {
        cookie: stateCookie,
      }),
      env,
      ctx,
    );
    expect(wrongStateCb.status).toBe(302);
    expect(wrongStateCb.headers.get("location")).toBe("/?authError=expired_state");

    // 5. Full valid PKCE login verifies SHA256(code_verifier) === code_challenge and sanitizes evil returnTo -> "/"
    const login = await signInWithMockGoogle(
      env,
      ctx,
      { sub: "google-sub-001", name: "Long" },
      { returnTo: "//evil.example" },
    );
    expect(login.redirectLocation).toBe("/");
    expect(await sha256Base64Url(login.capturedVerifier)).toBe(login.sentChallenge);

    // 6. GET /api/me returns signed-in user with oauthEnabled: true
    const me = (await (
      await worker.fetch(req("/api/me", { cookie: login.sessionCookie }), env, ctx)
    ).json()) as MeResponse;
    expect(me.oauthEnabled).toBe(true);
    expect(me.user?.displayName).toBe("Long");
    expect(me.user?.avatarUrl).toBe("https://lh3.googleusercontent.com/a/avatar");
    expect(me.toilet).toBeNull();

    // 7. POST /api/auth/logout deletes session row from D1 and revokes access immediately
    const logoutRes = await worker.fetch(
      req("/api/auth/logout", { method: "POST", cookie: login.sessionCookie }),
      env,
      ctx,
    );
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get("set-cookie")).toContain("Max-Age=0");
    const sessCount = (sqlite.prepare("SELECT COUNT(*) AS cnt FROM user_sessions").get() as { cnt: number }).cnt;
    expect(sessCount).toBe(0);

    const meAfterLogout = (await (
      await worker.fetch(req("/api/me", { cookie: login.sessionCookie }), env, ctx)
    ).json()) as MeResponse;
    expect(meAfterLogout.user).toBeNull();
  });

  it("supports shared café/school Wi-Fi (5 users creating toilets + 5 friends dropping poos on 1 IP) and cross-device login", async () => {
    const { db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();
    const sharedWifiIp = "203.0.113.250";

    // 1. Five different Google accounts on the EXACT SAME café Wi-Fi IP all create toilets cleanly!
    const createdSlugs: string[] = [];
    for (let i = 1; i <= 5; i++) {
      const login = await signInWithMockGoogle(
        env,
        ctx,
        { sub: `cafe-user-${i}`, name: `Friend${i}` },
        { ip: sharedWifiIp },
      );
      const createRes = await worker.fetch(
        req("/api/toilets", {
          method: "POST",
          ip: sharedWifiIp,
          cookie: login.sessionCookie,
          body: {
            ownerName: `Friend${i}`,
            bowlStyle: "classic",
            topper: "duck",
            backdrop: "subway",
            unlockMode: "instant",
          },
        }),
        env,
        ctx,
      );
      expect(createRes.status).toBe(201);
      const created = (await createRes.json()) as CreateToiletResponse;
      createdSlugs.push(created.slug);
    }
    expect(createdSlugs.length).toBe(5);
    const targetSlug = createdSlugs[0];

    // 2. Five different anonymous friends (NO login) on the EXACT SAME café Wi-Fi IP drop poos on Friend1's toilet!
    for (let i = 1; i <= 5; i++) {
      const drop = await worker.fetch(
        req(`/api/toilets/${targetSlug}/poos`, {
          method: "POST",
          ip: sharedWifiIp,
          body: {
            pooType: i % 2 === 0 ? "rose" : "spicy",
            senderName: `CafePal${i}`,
            message: `Secret note #${i} from café Wi-Fi!`,
          },
        }),
        env,
        ctx,
      );
      expect(drop.status).toBe(201);
    }

    // 3. One spamming friend device on that IP hits 429 on their 4th drop to the same toilet
    let spamDeviceCookie = "";
    for (let i = 1; i <= 3; i++) {
      const ok = await worker.fetch(
        req(`/api/toilets/${targetSlug}/poos`, {
          method: "POST",
          ip: sharedWifiIp,
          cookie: spamDeviceCookie || undefined,
          body: { pooType: "classic", senderName: "Spammer", message: `Burst ${i}` },
        }),
        env,
        ctx,
      );
      expect(ok.status).toBe(201);
      if (!spamDeviceCookie) spamDeviceCookie = getCookiePair(ok, "pmt_device");
    }
    const blockedFourth = await worker.fetch(
      req(`/api/toilets/${targetSlug}/poos`, {
        method: "POST",
        ip: sharedWifiIp,
        cookie: spamDeviceCookie,
        body: { pooType: "classic", senderName: "Spammer", message: "Burst 4" },
      }),
      env,
      ctx,
    );
    expect(blockedFourth.status).toBe(429);

    // 4. Cross-device login: Friend1 signs in from a brand-new phone/IP -> auto-redirects to /t/<slug> & reads all 8 secret notes via /view!
    const phoneLogin = await signInWithMockGoogle(
      env,
      ctx,
      { sub: "cafe-user-1", name: "Friend1" },
      { ip: "198.51.100.77", returnTo: "/" },
    );
    expect(phoneLogin.redirectLocation).toBe(`/t/${targetSlug}`);

    const viewRes = await worker.fetch(
      req(`/api/toilets/${targetSlug}/view?page=1`, {
        ip: "198.51.100.77",
        cookie: phoneLogin.sessionCookie,
      }),
      env,
      ctx,
    );
    expect(viewRes.status).toBe(200);
    const view = (await viewRes.json()) as ToiletViewResponse;
    expect(view.toilet.isOwner).toBe(true);
    expect(view.toilet.isAccountOwned).toBe(true);
    expect(view.poos.totalCount).toBe(8);
    expect(view.poos.items.every((p) => p.visibility === "readable" && p.message !== null)).toBe(true);
  });
});
