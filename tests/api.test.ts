import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import type {
  ApiErrorBody,
  CreateToiletResponse,
  MyToiletResponse,
  PooListResponse,
  ToiletPublic,
} from "@shared/types";
import worker from "../worker/index";

const SCHEMA_SQL =
  readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0002_auto_expiry.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0003_device_ip_limit.sql", import.meta.url), "utf8") +
  "\n" +
  readFileSync(new URL("../migrations/0004_security_hardening.sql", import.meta.url), "utf8");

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
  it("enforces server-side secrecy for clog-locked and stink-sealed poos", async () => {
    const { sqlite, db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();

    // 1. Owner creates a clog-goal toilet (unlocks at 3 poos) with Recovery PIN
    const createRes = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.1",
        body: {
          ownerName: "Long",
          bowlStyle: "gold",
          topper: "duck",
          backdrop: "nightclub",
          unlockMode: "clog",
          unlockCount: 3,
          pin: "plunge99",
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
    expect(created.ownerToken.length).toBeGreaterThan(20);

    // Ensure raw token and raw PIN are never persisted in SQLite
    const rawRow = sqlite
      .prepare("SELECT owner_token_hash, pin_hash FROM toilets WHERE slug = ?")
      .get(created.slug) as { owner_token_hash: string; pin_hash: string };
    expect(rawRow.owner_token_hash).not.toBe(created.ownerToken);
    expect(rawRow.pin_hash).not.toContain("plunge99");

    const ownerCookie = setCookie.split(";")[0];

    // 2. Two friends drop poos (1 secret, 1 public) — still below clog goal of 3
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

    // While locked (<3 poos), even the OWNER cannot read messages
    const ownerLockedList = (await (
      await worker.fetch(
        req(`/api/toilets/${created.slug}/poos`, { cookie: ownerCookie }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(ownerLockedList.unlockState.isUnlocked).toBe(false);
    expect(ownerLockedList.items.every((p) => p.message === null && p.visibility === "time_locked")).toBe(true);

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
    const visitorList = (await (
      await worker.fetch(req(`/api/toilets/${created.slug}/poos`, { ip: "198.51.100.9" }), env, ctx)
    ).json()) as PooListResponse;
    expect(visitorList.unlockState.isUnlocked).toBe(true);
    const byType = Object.fromEntries(visitorList.items.map((p) => [p.pooType, p]));
    expect(byType.unicorn.visibility).toBe("owner_only");
    expect(byType.unicorn.message).toBeNull();
    expect(byType.spicy.visibility).toBe("owner_only");
    expect(byType.spicy.message).toBeNull();
    expect(byType.ninja.visibility).toBe("owner_only");
    expect(byType.ninja.message).toBeNull();
    expect(byType.ninja.senderName).toBe("");

    // Owner view: reads ALL notes
    const ownerUnlockedList = (await (
      await worker.fetch(
        req(`/api/toilets/${created.slug}/poos`, { cookie: ownerCookie }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(ownerUnlockedList.items.every((p) => p.visibility === "readable" && p.message !== null)).toBe(true);

    // 4. Recovery PIN login on another device issues a valid owner session without breaking Golden Key
    const badPin = await worker.fetch(
      req(`/api/toilets/${created.slug}/auth`, {
        method: "POST",
        ip: "198.51.100.55",
        body: { pin: "wrongpin" },
      }),
      env,
      ctx,
    );
    expect(badPin.status).toBe(401);

    const goodPin = await worker.fetch(
      req(`/api/toilets/${created.slug}/auth`, {
        method: "POST",
        ip: "198.51.100.55",
        body: { pin: "plunge99" },
      }),
      env,
      ctx,
    );
    expect(goodPin.status).toBe(200);
    const pinSessionCookie = (goodPin.headers.get("set-cookie") ?? "").split(";")[0];
    expect(pinSessionCookie).not.toBe(ownerCookie);

    // Both PIN session AND original Golden Key can flush a poo
    const flushTargetId = ownerUnlockedList.items[0].id;
    const unauthFlush = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos/${flushTargetId}`, { method: "DELETE" }),
      env,
      ctx,
    );
    expect(unauthFlush.status).toBe(403);

    const authFlush = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos/${flushTargetId}`, {
        method: "DELETE",
        cookie: pinSessionCookie,
      }),
      env,
      ctx,
    );
    expect(authFlush.status).toBe(200);

    // Owner can lock stall door -> blocks new friend submissions
    const closeRes = await worker.fetch(
      req(`/api/toilets/${created.slug}`, {
        method: "PATCH",
        cookie: ownerCookie,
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
      req(`/api/toilets/${created.slug}`, { method: "DELETE", cookie: ownerCookie }),
      env,
      ctx,
    );
    expect(delRes.status).toBe(200);

    const afterDel = await worker.fetch(req(`/api/toilets/${created.slug}`), env, ctx);
    expect(afterDel.status).toBe(404);
  });

  it("enforces rate limits, honeypot, oversized body caps, emergency plunge, and pagination", async () => {
    const { db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();

    const futureDate = Date.now() + 2 * 24 * 60 * 60 * 1000;
    const createRes = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.1",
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

    // Same IP can drop 3 poos; 4th is rate-limited (429)
    for (let i = 1; i <= 3; i++) {
      const ok = await worker.fetch(
        req(`/api/toilets/${created.slug}/poos`, {
          method: "POST",
          ip: "198.51.100.20",
          body: { pooType: "classic", senderName: `Friend${i}`, message: `Msg ${i}` },
        }),
        env,
        ctx,
      );
      expect(ok.status).toBe(201);
    }
    const fourth = await worker.fetch(
      req(`/api/toilets/${created.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.20",
        body: { pooType: "classic", senderName: "Friend4", message: "Spam!" },
      }),
      env,
      ctx,
    );
    expect(fourth.status).toBe(429);

    // Drop 4 more from distinct IPs -> total 7 poos -> 2 pages (6 + 1)
    for (let i = 4; i <= 7; i++) {
      const res = await worker.fetch(
        req(`/api/toilets/${created.slug}/poos`, {
          method: "POST",
          ip: `198.51.100.${30 + i}`,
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
        ownerToken: created.ownerToken,
        body: { forceUnlocked: true },
      }),
      env,
      ctx,
    );
    expect(plunge.status).toBe(200);

    // Default GET /poos returns all 7 poos in one batch so the bowl can stack & overflow freely
    const allBatch = (await (
      await worker.fetch(
        req(`/api/toilets/${created.slug}/poos`, { ownerToken: created.ownerToken }),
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
        req(`/api/toilets/${created.slug}/poos?page=1&pageSize=6`, { ownerToken: created.ownerToken }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(page1.totalCount).toBe(7);
    expect(page1.totalPages).toBe(2);
    expect(page1.items.length).toBe(6);

    const page2 = (await (
      await worker.fetch(
        req(`/api/toilets/${created.slug}/poos?page=2&pageSize=6`, { ownerToken: created.ownerToken }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(page2.items.length).toBe(1);
  });

  it("enforces 1 active toilet per IP/device, passwordless device auto-login, Preview-as-Friend, wholesome drops, and 100-char nicknames", async () => {
    const { db } = createTestDb();
    const env = makeEnv(db);
    const ctx = makeCtx();

    // 1. Fresh device has no active toilet
    const emptyMe = (await (
      await worker.fetch(req("/api/me/toilet", { ip: "198.51.100.80" }), env, ctx)
    ).json()) as MyToiletResponse;
    expect(emptyMe.toilet).toBeNull();

    // 2. Create toilet with new skins -> sets both owner & device cookies
    const createA = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.80",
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
    const deviceCookie = getCookiePair(createA, "pmt_device");
    expect(deviceCookie).toContain("pmt_device=");

    // 3. GET /api/me/toilet with device cookie auto-discovers active toilet
    const foundMe = (await (
      await worker.fetch(req("/api/me/toilet", { ip: "198.51.100.99", cookie: deviceCookie }), env, ctx)
    ).json()) as MyToiletResponse;
    expect(foundMe.toilet?.slug).toBe(createdA.slug);
    expect(foundMe.toilet?.isOwner).toBe(true);

    // 4. Same device trying to create a 2nd toilet (even on a different IP) -> 409 TOILET_LIMIT_REACHED with existingSlug
    const dupDevice = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.99",
        cookie: deviceCookie,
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
    expect(dupDevice.status).toBe(409);
    const dupDeviceBody = (await dupDevice.json()) as ApiErrorBody;
    expect(dupDeviceBody.code).toBe("TOILET_LIMIT_REACHED");
    expect(dupDeviceBody.existingSlug).toBe(createdA.slug);

    // 5. Different device on SAME IP -> 409 IP_TOILET_LIMIT and NEVER leaks existingSlug (shared Wi-Fi privacy!)
    const dupIp = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.80",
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
    expect(dupIp.status).toBe(409);
    const dupIpBody = (await dupIp.json()) as ApiErrorBody;
    expect(dupIpBody.code).toBe("IP_TOILET_LIMIT");
    expect(dupIpBody.existingSlug).toBeUndefined();

    // 6. Wholesome drop + 100-char nickname succeeds; 101-char nickname rejected
    const name100 = "A".repeat(100);
    const dropWholesome = await worker.fetch(
      req(`/api/toilets/${createdA.slug}/poos`, {
        method: "POST",
        ip: "198.51.100.81",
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
        ip: "198.51.100.82",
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

    // 7. Passwordless Device Auto-Login reads secret notes without PIN or owner cookie!
    const deviceRead = (await (
      await worker.fetch(
        req(`/api/toilets/${createdA.slug}/poos`, { ip: "198.51.100.99", cookie: deviceCookie }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(deviceRead.isOwner).toBe(true);
    expect(deviceRead.items[0].senderName).toBe(name100);
    expect(deviceRead.items[0].visibility).toBe("readable");
    expect(deviceRead.items[0].message).toBe("Sending you a fresh rose!");

    // 8. Shared Wi-Fi safety: different device on SAME IP does NOT get auto-logged in!
    const sameIpVisitor = (await (
      await worker.fetch(req(`/api/toilets/${createdA.slug}/poos`, { ip: "198.51.100.80" }), env, ctx)
    ).json()) as PooListResponse;
    expect(sameIpVisitor.isOwner).toBe(false);
    expect(sameIpVisitor.items[0].visibility).toBe("owner_only");
    expect(sameIpVisitor.items[0].message).toBeNull();

    // 9. Preview-as-Friend hides owner status even on creator's device; { useDevice: true } restores it without PIN
    const logoutRes = await worker.fetch(
      req(`/api/toilets/${createdA.slug}/auth`, { method: "DELETE", cookie: deviceCookie }),
      env,
      ctx,
    );
    expect(logoutRes.status).toBe(200);
    const previewCookie = getCookiePair(logoutRes, `pmt_prev_${createdA.slug}`);
    expect(previewCookie).toBe(`pmt_prev_${createdA.slug}=1`);

    const previewList = (await (
      await worker.fetch(
        req(`/api/toilets/${createdA.slug}/poos`, { cookie: `${deviceCookie}; ${previewCookie}` }),
        env,
        ctx,
      )
    ).json()) as PooListResponse;
    expect(previewList.isOwner).toBe(false);
    expect(previewList.items[0].message).toBeNull();

    // Another device cannot abuse { useDevice: true }
    const strangerUnlock = await worker.fetch(
      req(`/api/toilets/${createdA.slug}/auth`, {
        method: "POST",
        ip: "198.51.100.80",
        body: { useDevice: true },
      }),
      env,
      ctx,
    );
    expect(strangerUnlock.status).toBe(401);

    // Creator's device unlocks in 1 tap via { useDevice: true }
    const deviceUnlock = await worker.fetch(
      req(`/api/toilets/${createdA.slug}/auth`, {
        method: "POST",
        cookie: `${deviceCookie}; ${previewCookie}`,
        body: { useDevice: true },
      }),
      env,
      ctx,
    );
    expect(deviceUnlock.status).toBe(200);
    const unlockedPayload = (await deviceUnlock.json()) as { authenticated: boolean; toilet: ToiletPublic };
    expect(unlockedPayload.toilet.isOwner).toBe(true);

    // 10. Deleting toilet frees both IP and device slot immediately so creating a fresh throne works!
    const delRes = await worker.fetch(
      req(`/api/toilets/${createdA.slug}`, { method: "DELETE", cookie: deviceCookie }),
      env,
      ctx,
    );
    expect(delRes.status).toBe(200);

    const createAfterDel = await worker.fetch(
      req("/api/toilets", {
        method: "POST",
        ip: "198.51.100.80",
        cookie: deviceCookie,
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
