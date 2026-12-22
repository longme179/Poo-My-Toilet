import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import type {
  ApiErrorBody,
  CreateToiletResponse,
  MeResponse,
  MyToiletResponse,
  PooListResponse,
  ToiletPublic,
  ToiletViewResponse,
} from "@shared/types";
import worker from "../worker/index";
import { hashPin, sha256Hex } from "../worker/lib/crypto";

const SCHEMA_SQL =
  readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0002_auto_expiry.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0003_device_ip_limit.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0004_security_hardening.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0005_oauth_and_shared_wifi.sql", import.meta.url), "utf8");

async function seedAuthSession(
  sqlite: DatabaseSync,
  userId: string,
  displayName = "Test User",
): Promise<string> {
  const now = Date.now();
  const token = `sess_tok_${userId}_${Math.random().toString(36).slice(2)}padding123456`;
  const tokenHash = await sha256Hex(token);
  sqlite
    .prepare(
      `INSERT OR IGNORE INTO users (id, provider, provider_sub, display_name, avatar_url, created_at, last_login_at)
       VALUES (?, 'google', ?, ?, NULL, ?, ?)`,
    )
    .run(userId, `sub_${userId}`, displayName, now, now);
  sqlite
    .prepare(
      "INSERT INTO user_sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    )
    .run(tokenHash, userId, now, now + 30 * 24 * 60 * 60 * 1000);
  return `pmt_session=${token}`;
}

function getCookiePair(res: Response, namePrefix: string): string {
  const cookies = res.headers.getSetCookie?.() ?? [res.headers.get("set-cookie") ?? ""];
  for (const raw of cookies) {
    const pair = raw.split(";")[0]?.trim() ?? "";
    if (pair.startsWith(`${namePrefix}=`)) return pair;
  }
  return "";
}

/** Minimal real SQLite-backed D1Database test harness using Node 22 built-in node:sqlite */
function createTestDb() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(SCHEMA_SQL);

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
        return {
          success: true,
          meta: { changes: Number(info.changes ?? 0) },
        };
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
        for (const s of statements) {
          results.push(await s.run());
        }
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

function makeEnv(db: D1Database): Env {
  return {
    DB: db,
    IP_HASH_SECRET: "vitest-api-secret-key-256bit",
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
  const promises: Promise<unknown>[] = [];
  return {
    waitUntil(p: Promise<unknown>) {
      promises.push(p);
    },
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
  } = {},
) {
  const headers = new Headers();
  headers.set("cf-connecting-ip", options.ip ?? "203.0.113.10");
  if (options.cookie) headers.set("cookie", options.cookie);
  if (options.ownerToken) headers.set("x-owner-token", options.ownerToken);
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

describe("Worker API end-to-end (real SQLite D1)", () => {
  it("enforces server-side secrecy for clog-locked and stink-sealed poos + legacy PIN fallback", async () => {
    const { sqlite, db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();
    const ownerSessionCookie = await seedAuthSession(sqlite, "u_long", "Long");

    // 1. Signed-in owner creates a clog-goal toilet (unlocks at 3 poos)
    const createRes = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.1",
        cookie: ownerSessionCookie,
        body: {
          ownerName: "Long",
          bowlStyle: "gold",
          topper: "duck",
          backdrop: "nightclub",
          unlockMode: "clog",
          unlockCount: 3,
        },
      }),
      env,
      ctx,
    );
    expect(createRes.status).toBe(201);
    const setCookie = createRes.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Secure");

    const created = (await createRes.json()) as CreateToiletResponse;
    expect(created.slug).toMatch(/^[a-z2-9]{8}$/);
    expect(created.ownerToken).toBe("");
    expect(created.toilet.isAccountOwned).toBe(true);

    // Ensure owner_user_id is bound and no raw token is leaked
    const rawRow = sqlite
      .prepare("SELECT owner_user_id, owner_token_hash FROM toilets WHERE slug = ?")
      .get(created.slug) as { owner_user_id: string; owner_token_hash: string };
    expect(rawRow.owner_user_id).toBe("u_long");
    expect(rawRow.owner_token_hash.length).toBe(64);

    // 2. Two friends drop poos (no login required!) — still below clog goal of 3
    const drop1 = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.2",
        body: {
          pooType: "spicy",
          garnish: "crown",
          senderName: "Minh",
          isSecret: true,
          message: "Super secret roast!",
        },
      }),
      env,
      ctx,
    );
    expect(drop1.status).toBe(201);

    const drop2 = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.3",
        body: {
          pooType: "unicorn",
          senderName: "An",
          isSecret: false,
          message: "Public birthday wish!",
        },
      }),
      env,
      ctx,
    );
    expect(drop2.status).toBe(201);

    // While locked (<3 poos), even the OWNER cannot read messages (tested via single-call /view)
    const ownerLockedView = (await (
      await worker.fetch(
        req(`/api/toilets/${created.slug}/view`, { cookie: ownerSessionCookie }),
        env,
        ctx,
      )
    ).json()) as ToiletViewResponse;
    expect(ownerLockedView.toilet.isOwner).toBe(true);
    expect(ownerLockedView.poos.unlockState.isUnlocked).toBe(false);
    expect(ownerLockedView.poos.items.every((p) => p.message === null && p.visibility === "time_locked")).toBe(true);

    // 3. Third friend drops an anonymous secret poo -> triggers clog unlock!
    const drop3 = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.4",
        body: {
          pooType: "ninja",
          isAnonymous: true,
          isSecret: true,
          message: "You clogged it!",
        },
      }),
      env,
      ctx,
    );
    expect(drop3.status).toBe(201);

    // Visitor view: ALL notes are strictly owner-only (even if client sent isSecret: false)
    const visitorView = (await (
      await worker.fetch(req(`/api/toilets/${created.slug}/view`, { ip: "198.51.100.9" }), env, ctx)
    ).json()) as ToiletViewResponse;
    expect(visitorView.toilet.isOwner).toBe(false);
    expect(visitorView.poos.unlockState.isUnlocked).toBe(true);
    const byType = Object.fromEntries(visitorView.poos.items.map((p) => [p.pooType, p]));
    expect(byType.unicorn.visibility).toBe("owner_only");
    expect(byType.unicorn.message).toBeNull();
    expect(byType.spicy.visibility).toBe("owner_only");
    expect(byType.spicy.message).toBeNull();
    expect(byType.ninja.visibility).toBe("owner_only");
    expect(byType.ninja.message).toBeNull();
    expect(byType.ninja.senderName).toBe("");

    // Owner view: reads ALL notes via /view
    const ownerUnlockedView = (await (
      await worker.fetch(
        req(`/api/toilets/${created.slug}/view`, { cookie: ownerSessionCookie }),
        env,
        ctx,
      )
    ).json()) as ToiletViewResponse;
    expect(ownerUnlockedView.poos.items.every((p) => p.visibility === "readable" && p.message !== null)).toBe(true);

    // Unauthenticated visitor cannot flush; signed-in owner can flush
    const flushTargetId = ownerUnlockedView.poos.items[0].id;
    const unauthFlush = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos/${flushTargetId}`, { method: "DELETE" }),
      env,
      ctx,
    );
    expect(unauthFlush.status).toBe(403);

    const authFlush = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos/${flushTargetId}`, {
        method: "DELETE",
        cookie: ownerSessionCookie,
      }),
      env,
      ctx,
    );
    expect(authFlush.status).toBe(200);

    // Owner can lock stall door -> blocks new friend submissions
    const closeRes = await worker.fetch(
      req(`/api/toilets/${created.slug}`, {
        method: "PATCH",
        cookie: ownerSessionCookie,
        body: { isClosed: true },
      }),
      env,
      ctx,
    );
    expect(closeRes.status).toBe(200);
    const closedToilet = (await closeRes.json()) as ToiletPublic;
    expect(closedToilet.isClosed).toBe(true);

    const blockedDrop = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.77",
        body: { pooType: "classic", senderName: "Late", message: "Open up!" },
      }),
      env,
      ctx,
    );
    expect(blockedDrop.status).toBe(403);

    // Owner deletes toilet -> 404 thereafter
    const delRes = await worker.fetch(
      req(`/api/toilets/${created.slug}`, { method: "DELETE", cookie: ownerSessionCookie }),
      env,
      ctx,
    );
    expect(delRes.status).toBe(200);

    const afterDel = await worker.fetch(req(`/api/toilets/${created.slug}`), env, ctx);
    expect(afterDel.status).toBe(404);

    // 4. Backward compatibility: legacy pre-OAuth toilet (owner_user_id IS NULL) still supports PIN login
    const legacyPinHash = await hashPin("plunge99");
    const legacyTokenHash = await sha256Hex("legacy-golden-token-1234567890");
    sqlite
      .prepare(
        `INSERT INTO toilets (
          slug, owner_name, bowl_style, topper, backdrop,
          unlock_mode, unlock_at, unlock_count, force_unlocked, is_closed,
          owner_token_hash, pin_hash, created_at, last_active_at, owner_user_id
        ) VALUES ('legacy01', 'OldOwner', 'classic', 'duck', 'subway', 'instant', NULL, NULL, 0, 0, ?, ?, ?, ?, NULL)`,
      )
      .run(legacyTokenHash, legacyPinHash, Date.now(), Date.now());

    const badPin = await worker.fetch(
      req("/api/toilets/legacy01/auth", { method: "POST", ip: "198.51.100.55", body: { pin: "wrongpin" } }),
      env,
      ctx,
    );
    expect(badPin.status).toBe(401);

    const goodPin = await worker.fetch(
      req("/api/toilets/legacy01/auth", { method: "POST", ip: "198.51.100.55", body: { pin: "plunge99" } }),
      env,
      ctx,
    );
    expect(goodPin.status).toBe(200);
    const pinCookie = getCookiePair(goodPin, "pmt_own_legacy01");
    expect(pinCookie).toContain("pmt_own_legacy01=");
    const legacyCheck = (await (
      await worker.fetch(req("/api/toilets/legacy01", { cookie: pinCookie }), env, ctx)
    ).json()) as ToiletPublic;
    expect(legacyCheck.isOwner).toBe(true);
    expect(legacyCheck.isAccountOwned).toBe(false);
  });

  it("enforces rate limits, honeypot, oversized body caps, emergency plunge, and pagination", async () => {
    const { sqlite, db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();
    const ownerSession = await seedAuthSession(sqlite, "u_dave", "Dave");

    const futureDate = Date.now() + 2 * 24 * 60 * 60 * 1000;
    const createRes = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.1",
        cookie: ownerSession,
        body: {
          ownerName: "Dave",
          bowlStyle: "bidet",
          topper: "plunger",
          backdrop: "subway",
          unlockMode: "date",
          unlockAt: futureDate,
        },
      }),
      env,
      ctx,
    );
    const created = (await createRes.json()) as CreateToiletResponse;

    // Honeypot rejected
    const spam = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.2",
        body: { pooType: "classic", senderName: "Bot", message: "Hi", website: "spam.org" },
      }),
      env,
      ctx,
    );
    expect(spam.status).toBe(400);

    // Oversized body (>8 KB) rejected with 413
    const huge = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.2",
        body: { pooType: "classic", senderName: "Big", message: "x".repeat(9_000) },
      }),
      env,
      ctx,
    );
    expect(huge.status).toBe(413);

    // Same device can drop 3 poos; 4th on same device is rate-limited (429)
    let friendDeviceCookie = "";
    for (let i = 1; i <= 3; i++) {
      const ok = await worker.fetch(
        req(`/api/toilets/${created.slug}/poos`, {
          method: "POST",
          ip: "198.51.100.20",
          cookie: friendDeviceCookie || undefined,
          body: { pooType: "classic", senderName: `Friend${i}`, message: `Msg ${i}` },
        }),
        env,
        ctx,
      );
      expect(ok.status).toBe(201);
      if (!friendDeviceCookie) {
        friendDeviceCookie = getCookiePair(ok, "pmt_device");
        expect(friendDeviceCookie).toContain("pmt_device=");
      }
    }
    const fourth = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.20",
        cookie: friendDeviceCookie,
        body: { pooType: "classic", senderName: "Friend4", message: "Spam!" },
      }),
      env,
      ctx,
    );
    expect(fourth.status).toBe(429);

    // Drop 4 more from distinct friends (even on SAME shared Wi-Fi IP!) -> total 7 poos
    for (let i = 4; i <= 7; i++) {
      const res = await worker.fetch(
        req(`/api/toilets/${created.slug}/poos`, {
          method: "POST",
          ip: "198.51.100.20",
          body: { pooType: "matcha", senderName: `Pal${i}`, message: `Note ${i}` },
        }),
        env,
        ctx,
      );
      expect(res.status).toBe(201);
    }

    // Emergency plunge unlocks date-locked toilet for owner immediately
    const plunge = await worker.fetch(
      req(`/api/toilets/${created.slug}`, {
        method: "PATCH",
        cookie: ownerSession,
        body: { forceUnlocked: true },
      }),
      env,
      ctx,
    );
    expect(plunge.status).toBe(200);

    // Default GET /poos returns all 7 poos in one batch so the bowl can stack & overflow freely
    const allBatch = (await (
      await worker.fetch(
        req(`/api/toilets/${created.slug}/poos`, { cookie: ownerSession }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(allBatch.totalCount).toBe(7);
    expect(allBatch.totalPages).toBe(1);
    expect(allBatch.items.length).toBe(7);
    expect(allBatch.items[0].visibility).toBe("readable");

    // Explicit ?pageSize=6 pagination still works for massive viral toilets
    const page1 = (await (
      await worker.fetch(
        req(`/api/toilets/${created.slug}/poos?page=1&pageSize=6`, { cookie: ownerSession }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(page1.totalCount).toBe(7);
    expect(page1.totalPages).toBe(2);
    expect(page1.items.length).toBe(6);

    const page2 = (await (
      await worker.fetch(
        req(`/api/toilets/${created.slug}/poos?page=2&pageSize=6`, { cookie: ownerSession }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(page2.items.length).toBe(1);
  });

  it("enforces 1 active toilet per Google account (shared-Wi-Fi friendly), Preview-as-Friend, wholesome drops, and 100-char nicknames", async () => {
    const { sqlite, db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();
    const userASession = await seedAuthSession(sqlite, "u_alice", "Long");
    const userBSession = await seedAuthSession(sqlite, "u_bob", "Roommate");

    // 1. Fresh signed-in account has no active toilet yet
    const emptyMe = (await (
      await worker.fetch(req("/api/me", { ip: "198.51.100.80", cookie: userASession }), env, ctx)
    ).json()) as MeResponse;
    expect(emptyMe.user?.id).toBe("u_alice");
    expect(emptyMe.toilet).toBeNull();

    // 2. User A creates toilet with new skins
    const createA = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.80",
        cookie: userASession,
        body: {
          ownerName: "Long",
          bowlStyle: "sakura_bowl",
          topper: "cat",
          backdrop: "vaporwave",
          unlockMode: "instant",
        },
      }),
      env,
      ctx,
    );
    expect(createA.status).toBe(201);
    const createdA = (await createA.json()) as CreateToiletResponse;

    // 3. GET /api/me & /api/me/toilet auto-discover active toilet from any IP
    const foundMe = (await (
      await worker.fetch(req("/api/me/toilet", { ip: "198.51.100.99", cookie: userASession }), env, ctx)
    ).json()) as MyToiletResponse;
    expect(foundMe.toilet?.slug).toBe(createdA.slug);
    expect(foundMe.toilet?.isOwner).toBe(true);

    // 4. Same Google account trying to create a 2nd toilet (even on a different IP) -> 409 TOILET_LIMIT_REACHED with existingSlug
    const dupAccount = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.99",
        cookie: userASession,
        body: {
          ownerName: "Second",
          bowlStyle: "lava",
          topper: "bonsai",
          backdrop: "checker",
          unlockMode: "instant",
        },
      }),
      env,
      ctx,
    );
    expect(dupAccount.status).toBe(409);
    const dupBody = (await dupAccount.json()) as ApiErrorBody;
    expect(dupBody.code).toBe("TOILET_LIMIT_REACHED");
    expect(dupBody.existingSlug).toBe(createdA.slug);

    // 5. Shared Café/School Wi-Fi: User B on the EXACT SAME IP creates their own toilet cleanly (201)!
    const sameIpOtherUser = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.80",
        cookie: userBSession,
        body: {
          ownerName: "Roommate",
          bowlStyle: "crystal",
          topper: "fishbowl",
          backdrop: "subway",
          unlockMode: "instant",
        },
      }),
      env,
      ctx,
    );
    expect(sameIpOtherUser.status).toBe(201);

    // 6. Wholesome drop + 100-char nickname succeeds; 101-char nickname rejected
    const name100 = "A".repeat(100);
    const dropWholesome = await worker.fetch(
      req(`/api/toilets/${createdA.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.80",
        body: {
          pooType: "rose",
          garnish: "halo",
          senderName: name100,
          message: "Sending you a fresh rose!",
        },
      }),
      env,
      ctx,
    );
    expect(dropWholesome.status).toBe(201);

    const dropTooLong = await worker.fetch(
      req(`/api/toilets/${createdA.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.80",
        body: {
          pooType: "soap",
          senderName: "B".repeat(101),
          message: "Too long nickname",
        },
      }),
      env,
      ctx,
    );
    expect(dropTooLong.status).toBe(400);

    // 7. User A reads secret notes from another IP cleanly
    const ownerRead = (await (
      await worker.fetch(
        req(`/api/toilets/${createdA.slug}/poos`, { ip: "198.51.100.99", cookie: userASession }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(ownerRead.isOwner).toBe(true);
    expect(ownerRead.items[0].senderName).toBe(name100);
    expect(ownerRead.items[0].visibility).toBe("readable");
    expect(ownerRead.items[0].message).toBe("Sending you a fresh rose!");

    // 8. Shared Wi-Fi safety: User B on SAME IP does NOT get owner access to User A's toilet!
    const sameIpOtherVisitor = (await (
      await worker.fetch(
        req(`/api/toilets/${createdA.slug}/poos`, { ip: "198.51.100.80", cookie: userBSession }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(sameIpOtherVisitor.isOwner).toBe(false);
    expect(sameIpOtherVisitor.items[0].visibility).toBe("owner_only");
    expect(sameIpOtherVisitor.items[0].message).toBeNull();

    // 9. Preview-as-Friend hides owner status; { useAccount: true } restores it cleanly
    const logoutRes = await worker.fetch(
      req(`/api/toilets/${createdA.slug}/auth`, { method: "DELETE", cookie: userASession }),
      env,
      ctx,
    );
    expect(logoutRes.status).toBe(200);
    const previewCookie = getCookiePair(logoutRes, `pmt_prev_${createdA.slug}`);
    expect(previewCookie).toBe(`pmt_prev_${createdA.slug}=1`);

    const previewList = (await (
      await worker.fetch(
        req(`/api/toilets/${createdA.slug}/poos`, { cookie: `${userASession}; ${previewCookie}` }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(previewList.isOwner).toBe(false);
    expect(previewList.items[0].message).toBeNull();

    // User B cannot abuse { useAccount: true } on User A's toilet
    const strangerUnlock = await worker.fetch(
      req(`/api/toilets/${createdA.slug}/auth`, {
        method: "POST",
        cookie: userBSession,
        body: { useAccount: true },
      }),
      env,
      ctx,
    );
    expect(strangerUnlock.status).toBe(401);

    // Owner unlocks in 1 tap via { useAccount: true }
    const accountUnlock = await worker.fetch(
      req(`/api/toilets/${createdA.slug}/auth`, {
        method: "POST",
        cookie: `${userASession}; ${previewCookie}`,
        body: { useAccount: true },
      }),
      env,
      ctx,
    );
    expect(accountUnlock.status).toBe(200);
    const unlockedPayload = (await accountUnlock.json()) as { authenticated: boolean; toilet: ToiletPublic };
    expect(unlockedPayload.toilet.isOwner).toBe(true);

    // 10. Deleting toilet frees account slot immediately so creating a fresh throne works!
    const delRes = await worker.fetch(
      req(`/api/toilets/${createdA.slug}`, { method: "DELETE", cookie: userASession }),
      env,
      ctx,
    );
    expect(delRes.status).toBe(200);

    const createAfterDel = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.80",
        cookie: userASession,
        body: {
          ownerName: "Long v2",
          bowlStyle: "gaming",
          topper: "trophy",
          backdrop: "checker",
          unlockMode: "instant",
        },
      }),
      env,
      ctx,
    );
    expect(createAfterDel.status).toBe(201);
  });
});
