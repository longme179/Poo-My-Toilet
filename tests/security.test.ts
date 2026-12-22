import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_POOS_PER_TOILET, OWNER_SESSION_TTL_MS } from "@shared/catalog";
import type { ApiErrorBody, CreateToiletResponse } from "@shared/types";
import { loadSavedToilets, rememberToilet } from "../src/lib/storage";
import worker from "../worker/index";
import { generateSlug, hashPin, sha256Hex } from "../worker/lib/crypto";
import { sweepExpiredToilets } from "../worker/lib/expiry";
import { hashClientIp } from "../worker/lib/http";
import { checkRateLimit } from "../worker/lib/rateLimit";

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

async function seedAuthSession(sqlite: DatabaseSync, userId: string): Promise<string> {
  const now = Date.now();
  const token = `sec_tok_${userId}_${Math.random().toString(36).slice(2)}padding123456`;
  const tokenHash = await sha256Hex(token);
  sqlite
    .prepare(
      `INSERT OR IGNORE INTO users (id, provider, provider_sub, display_name, avatar_url, created_at, last_login_at)
       VALUES (?, 'google', ?, 'SecUser', NULL, ?, ?)`,
    )
    .run(userId, `sub_${userId}`, now, now);
  sqlite
    .prepare(
      "INSERT INTO user_sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    )
    .run(tokenHash, userId, now, now + OWNER_SESSION_TTL_MS);
  return `pmt_session=${token}`;
}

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
        const results = [];
        for (const s of statements) results.push(await s.run());
        sqlite.exec("COMMIT");
        return results;
      } catch (err) {
        sqlite.exec("ROLLBACK");
        throw err;
      }
    },
  };

  return { sqlite, db: d1 as unknown as D1Database };
}

function makeEnv(db: D1Database, secret = "super-secret-hmac-key-256"): Env {
  return {
    DB: db,
    IP_HASH_SECRET: secret,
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

function req(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    ip?: string;
    cookie?: string;
    ownerToken?: string;
    origin?: string;
    fetchSite?: string;
  } = {},
) {
  const headers = new Headers();
  headers.set("cf-connecting-ip", options.ip ?? "203.0.113.50");
  if (options.cookie) headers.set("cookie", options.cookie);
  if (options.ownerToken) headers.set("x-owner-token", options.ownerToken);
  if (options.origin) headers.set("origin", options.origin);
  if (options.fetchSite) headers.set("sec-fetch-site", options.fetchSite);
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

describe("Security hardening regression suite (F-01 through F-11)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("F-01: never stores ownerToken in localStorage and scrubs legacy plaintext tokens on read", () => {
    const store = new Map<string, string>();
    store.set(
      "pmt_my_toilets",
      JSON.stringify([
        { slug: "abcd1234", ownerName: "Long", bowlStyle: "gold", ownerToken: "LEAKED_SECRET_TOKEN" },
      ]),
    );
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });

    const loaded = loadSavedToilets();
    expect(loaded).toEqual([{ slug: "abcd1234", ownerName: "Long", bowlStyle: "gold" }]);
    expect(store.get("pmt_my_toilets")).not.toContain("LEAKED_SECRET_TOKEN");

    rememberToilet({ slug: "efgh5678", ownerName: "An", bowlStyle: "classic" });
    expect(store.get("pmt_my_toilets")).not.toContain("ownerToken");
  });

  it("F-02: hashes client IPs with keyed HMAC-SHA256 instead of unsalted public prefix", async () => {
    const { db } = createTestDb();
    const request = req("/api/health", { ip: "198.51.100.77" });
    const legacyUnsalted = (await sha256Hex("pmt-ip:198.51.100.77")).slice(0, 32);
    const hmacA = await hashClientIp(request, makeEnv(db, "secret-alpha"), 32);
    const hmacB = await hashClientIp(request, makeEnv(db, "secret-beta"), 32);

    expect(hmacA).not.toBe(legacyUnsalted);
    expect(hmacA).not.toBe(hmacB);
    expect(hmacA).toMatch(/^[0-9a-f]{32}$/);
  });

  it("F-03: enforces atomic rate limits with zero TOCTOU overshoot under parallel bursts", async () => {
    const { db } = createTestDb();
    const env = makeEnv(db);
    const request = req("/api/toilets", { ip: "198.51.100.91" });

    const decisions = await Promise.all(
      Array.from({ length: 10 }, () => checkRateLimit(db, request, env, "burst_test", 3, 60_000, 1_800_000_000_000)),
    );
    const allowedCount = decisions.filter((d) => d.allowed).length;
    const deniedCount = decisions.filter((d) => !d.allowed).length;
    expect(allowedCount).toBe(3);
    expect(deniedCount).toBe(7);
  });

  it("F-04: enforces UNIQUE constraints against concurrent 1-per-account creation races", async () => {
    const { sqlite, db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();
    const sessionCookie = await seedAuthSession(sqlite, "u_race");

    const makeBody = (i: number) => ({
      ownerName: `Race${i}`,
      bowlStyle: "classic",
      topper: "duck",
      backdrop: "subway",
      unlockMode: "instant",
    });

    const responses = await Promise.all(
      Array.from({ length: 4 }, (_, i) =>
        worker.fetch(
          req("/api/toilets", { method: "POST", ip: "198.51.100.44", cookie: sessionCookie, body: makeBody(i) }),
          env,
          ctx,
        ),
      ),
    );
    const statuses = responses.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409, 409, 409]);

    const rowCount = (sqlite.prepare("SELECT COUNT(*) AS cnt FROM toilets").get() as { cnt: number }).cnt;
    expect(rowCount).toBe(1);
  });

  it("F-05 & F-06 & F-11: enforces 6-char PIN floor, global per-slug PIN cap, auth throttling, session TTL & PIN-change revocation", async () => {
    const { sqlite, db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();
    const sessionCookie = await seedAuthSession(sqlite, "u_pin");

    // 4-char new PIN rejected
    const shortPinRes = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.10",
        cookie: sessionCookie,
        body: {
          ownerName: "Owner",
          bowlStyle: "classic",
          topper: "duck",
          backdrop: "subway",
          unlockMode: "instant",
          pin: "1234",
        },
      }),
      env,
      ctx,
    );
    expect(shortPinRes.status).toBe(400);

    // Seed a legacy pre-OAuth toilet (owner_user_id IS NULL) to verify legacy PIN / session / throttling security
    const legacySlug = "legpin01";
    const legacyOwnerToken = "legacy-golden-plunger-secret-token-99";
    const legacyOwnerHash = await sha256Hex(legacyOwnerToken);
    const legacyPinHash = await hashPin("secret99");
    sqlite
      .prepare(
        `INSERT INTO toilets (
          slug, owner_name, bowl_style, topper, backdrop,
          unlock_mode, unlock_at, unlock_count, force_unlocked, is_closed,
          owner_token_hash, pin_hash, created_at, last_active_at, owner_user_id
        ) VALUES (?, 'Owner', 'classic', 'duck', 'subway', 'instant', NULL, NULL, 0, 0, ?, ?, ?, ?, NULL)`,
      )
      .run(legacySlug, legacyOwnerHash, legacyPinHash, Date.now(), Date.now());
    const created = { slug: legacySlug, ownerToken: legacyOwnerToken };

    // F-06: Create 2 PIN sessions, expire one (>30d), and revoke the other by updating PIN
    const pinLogin1 = await worker.fetch(
      req(`/api/toilets/${created.slug}/auth`, {
        method: "POST",
        ip: "198.51.100.21",
        body: { pin: "secret99" },
      }),
      env,
      ctx,
    );
    expect(pinLogin1.status).toBe(200);
    const sessCookie1 = (pinLogin1.headers.getSetCookie?.() ?? [])[0]?.split(";")[0] ?? "";

    // Backdate sessCookie1 past 30-day TTL -> must be rejected as owner!
    sqlite
      .prepare("UPDATE owner_sessions SET created_at = ? WHERE toilet_slug = ?")
      .run(Date.now() - OWNER_SESSION_TTL_MS - 60_000, created.slug);

    const expiredCheck = await worker.fetch(
      req(`/api/toilets/${created.slug}`, { cookie: sessCookie1 }),
      env,
      ctx,
    );
    expect(((await expiredCheck.json()) as { isOwner: boolean }).isOwner).toBe(false);

    // Cron sweeps expired owner_sessions even on active toilets
    await sweepExpiredToilets(db, Date.now());
    const remainingExpired = (
      sqlite.prepare("SELECT COUNT(*) AS cnt FROM owner_sessions WHERE toilet_slug = ?").get(created.slug) as {
        cnt: number;
      }
    ).cnt;
    expect(remainingExpired).toBe(0);

    // Fresh PIN session -> owner updates PIN via Golden Key -> existing PIN session revoked immediately!
    const pinLogin2 = await worker.fetch(
      req(`/api/toilets/${created.slug}/auth`, {
        method: "POST",
        ip: "198.51.100.22",
        body: { pin: "secret99" },
      }),
      env,
      ctx,
    );
    const sessCookie2 = (pinLogin2.headers.getSetCookie?.() ?? [])[0]?.split(";")[0] ?? "";
    expect(
      ((await (await worker.fetch(req(`/api/toilets/${created.slug}`, { cookie: sessCookie2 }), env, ctx)).json()) as {
        isOwner: boolean;
      }).isOwner,
    ).toBe(true);

    const updatePin = await worker.fetch(
      req(`/api/toilets/${created.slug}`, {
        method: "PATCH",
        ownerToken: created.ownerToken,
        body: { pin: "newpin77" },
      }),
      env,
      ctx,
    );
    expect(updatePin.status).toBe(200);

    const afterPinUpdate = await worker.fetch(
      req(`/api/toilets/${created.slug}`, { cookie: sessCookie2 }),
      env,
      ctx,
    );
    expect(((await afterPinUpdate.json()) as { isOwner: boolean }).isOwner).toBe(false);

    // F-05: Distributed rotating-IP PIN brute force hits global per-slug cap (15/hr -> 16th fails 429)
    // (2 successful PIN logins already used 2 of 15 slots in this hour!)
    let hitGlobal429 = false;
    for (let i = 0; i < 16; i++) {
      const attempt = await worker.fetch(
        req(`/api/toilets/${created.slug}/auth`, {
          method: "POST",
          ip: `198.51.200.${i + 1}`,
          body: { pin: "wrongpin" },
        }),
        env,
        ctx,
      );
      if (attempt.status === 429) {
        hitGlobal429 = true;
        break;
      }
    }
    expect(hitGlobal429).toBe(true);

    // F-11: ownerToken / useDevice auth is throttled (21st attempt from same IP -> 429)
    let hitAuth429 = false;
    for (let i = 0; i < 22; i++) {
      const res = await worker.fetch(
        req(`/api/toilets/${created.slug}/auth`, {
          method: "POST",
          ip: "198.51.210.5",
          body: { useDevice: true },
        }),
        env,
        ctx,
      );
      if (res.status === 429) {
        hitAuth429 = true;
        break;
      }
    }
    expect(hitAuth429).toBe(true);
  });

  it("F-07: atomically enforces MAX_POOS_PER_TOILET (500) cap and returns 409 TOILET_FULL", async () => {
    const { sqlite, db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();
    const sessionCookie = await seedAuthSession(sqlite, "u_viral");

    const createRes = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.60",
        cookie: sessionCookie,
        body: {
          ownerName: "Viral",
          bowlStyle: "gold",
          topper: "crown",
          backdrop: "subway",
          unlockMode: "instant",
        },
      }),
      env,
      ctx,
    );
    const created = (await createRes.json()) as CreateToiletResponse;

    // Bulk-seed MAX_POOS_PER_TOILET rows directly in SQLite
    sqlite.exec("BEGIN");
    const stmt = sqlite.prepare(
      `INSERT INTO poos (id, toilet_slug, poo_type, garnish, sender_name, is_anonymous, is_secret, message, slot_seed, created_at)
       VALUES (?, ?, 'classic', 'none', 'Pal', 0, 1, 'Hi', 1, ?)`,
    );
    const now = Date.now();
    for (let i = 0; i < MAX_POOS_PER_TOILET; i++) {
      stmt.run(`p_${i}`, created.slug, now + i);
    }
    sqlite.exec("COMMIT");

    const overflowRes = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.61",
        body: { pooType: "rose", senderName: "Extra", message: "Too full!" },
      }),
      env,
      ctx,
    );
    expect(overflowRes.status).toBe(409);
    const body = (await overflowRes.json()) as ApiErrorBody;
    expect(body.code).toBe("TOILET_FULL");
  });

  it("F-08, F-09, F-10: attaches HSTS & security headers on /api/* and /t/* and blocks cross-origin CSRF mutations", async () => {
    const { sqlite, db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();
    const sessionCookie = await seedAuthSession(sqlite, "u_csrf");

    // F-08 & F-09 on /api/health
    const health = await worker.fetch(req("/api/health"), env, ctx);
    expect(health.status).toBe(200);
    expect(health.headers.get("strict-transport-security")).toContain("max-age=31536000");
    expect(health.headers.get("x-content-type-options")).toBe("nosniff");
    expect(health.headers.get("x-frame-options")).toBe("DENY");
    expect(health.headers.get("referrer-policy")).toBe("no-referrer");
    expect(health.headers.get("content-security-policy")).toContain("default-src 'none'");

    // F-08 & F-09 on /t/:slug OG page
    const ogRes = await worker.fetch(req("/t/abcd1234"), env, ctx);
    expect(ogRes.headers.get("strict-transport-security")).toContain("max-age=31536000");
    expect(ogRes.headers.get("x-content-type-options")).toBe("nosniff");
    expect(ogRes.headers.get("x-frame-options")).toBe("DENY");
    expect(ogRes.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");

    // F-10: Cross-origin Origin rejected on POST and DELETE
    const evilOriginPost = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        origin: "https://evil.example",
        body: { ownerName: "X", bowlStyle: "classic", topper: "duck", backdrop: "subway", unlockMode: "instant" },
      }),
      env,
      ctx,
    );
    expect(evilOriginPost.status).toBe(403);
    expect(((await evilOriginPost.json()) as ApiErrorBody).code).toBe("CSRF_REJECTED");

    const evilSiteDelete = await worker.fetch(
      req("/api/toilets/abcd1234/auth", {
        method: "DELETE",
        fetchSite: "cross-site",
      }),
      env,
      ctx,
    );
    expect(evilSiteDelete.status).toBe(403);
    expect(((await evilSiteDelete.json()) as ApiErrorBody).code).toBe("CSRF_REJECTED");

    // Same-origin mutation passes CSRF guard cleanly
    const sameOriginCreate = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.77",
        cookie: sessionCookie,
        origin: "https://poomytoilet.example",
        fetchSite: "same-origin",
        body: { ownerName: "Safe", bowlStyle: "classic", topper: "duck", backdrop: "subway", unlockMode: "instant" },
      }),
      env,
      ctx,
    );
    expect(sameOriginCreate.status).toBe(201);
  });

  it("F-11: generates slugs without modulo bias across alphabet", () => {
    const counts = new Map<string, number>();
    const samples = 3100; // 3100 * 8 = 24,800 chars -> expected ~800 per char
    for (let i = 0; i < samples; i++) {
      const slug = generateSlug(8);
      for (const ch of slug) {
        counts.set(ch, (counts.get(ch) ?? 0) + 1);
      }
    }
    expect(counts.size).toBe(31);
    const values = Array.from(counts.values());
    const min = Math.min(...values);
    const max = Math.max(...values);
    // Expected mean 800, stddev ~28; unbiased 24.8k sample should stay comfortably within [650, 950]
    expect(min).toBeGreaterThan(650);
    expect(max).toBeLessThan(950);
  });
});
