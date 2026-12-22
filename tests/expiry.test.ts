import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { INACTIVE_TTL_MS, POST_UNLOCK_GRACE_MS } from "@shared/catalog";
import { computeExpiresAt } from "@shared/validation";
import { buildQrMatrix } from "../src/lib/storyCard";
import worker from "../worker/index";
import { purgeToiletByOwner, sweepExpiredToilets } from "../worker/lib/expiry";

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

function seedToilet(
  sqlite: DatabaseSync,
  opts: {
    slug: string;
    createdAt: number;
    lastActiveAt: number;
    unlockMode?: "instant" | "date" | "clog";
    unlockAt?: number | null;
    pooCreatedAt?: number;
  },
) {
  sqlite
    .prepare(
      `INSERT INTO toilets (
        slug, owner_name, bowl_style, topper, backdrop,
        unlock_mode, unlock_at, unlock_count, force_unlocked, is_closed,
        owner_token_hash, pin_hash, created_at, last_active_at
      ) VALUES (?, 'Owner', 'classic', 'duck', 'subway', ?, ?, NULL, 0, 0, 'hash', NULL, ?, ?)`,
    )
    .run(
      opts.slug,
      opts.unlockMode ?? "instant",
      opts.unlockAt ?? null,
      opts.createdAt,
      opts.lastActiveAt,
    );

  sqlite
    .prepare("INSERT INTO owner_sessions (token_hash, toilet_slug, created_at) VALUES (?, ?, ?)")
    .run(`sess_${opts.slug}`, opts.slug, opts.createdAt);

  sqlite
    .prepare("INSERT INTO rate_limits (bucket_key, count, window_start) VALUES (?, 1, ?)")
    .run(`drop:${opts.slug}:abc123`, opts.createdAt);
  sqlite
    .prepare("INSERT INTO rate_limits (bucket_key, count, window_start) VALUES (?, 1, ?)")
    .run(`drop_dev:${opts.slug}:dev123`, opts.createdAt);

  if (opts.pooCreatedAt !== undefined) {
    sqlite
      .prepare(
        `INSERT INTO poos (
          id, toilet_slug, poo_type, garnish, sender_name,
          is_anonymous, is_secret, message, slot_seed, created_at
        ) VALUES (?, ?, 'classic', 'none', 'Friend', 0, 1, 'Keep me safe!', 1, ?)`,
      )
      .run(`poo_${opts.slug}`, opts.slug, opts.pooCreatedAt);
  }
}

describe("Data-safety & 30-day auto-expiry audit", () => {
  const DAY = 24 * 60 * 60 * 1000;
  const NOW = 1_800_000_000_000; // Well above MIN_VALID_EPOCH_MS

  it("never deletes fresh toilets with last_active_at=0, recently commented toilets, or Date-locked toilets within grace", async () => {
    const { sqlite, db } = createTestDb();

    // 1. Fresh toilet created 10s ago with last_active_at=0 (deploy transition window!)
    seedToilet(sqlite, { slug: "fresh001", createdAt: NOW - 10_000, lastActiveAt: 0, pooCreatedAt: NOW - 5_000 });

    // 2. 45-day-old toilet with stale last_active_at, BUT received a poo 2 days ago
    seedToilet(sqlite, {
      slug: "recentp2",
      createdAt: NOW - 45 * DAY,
      lastActiveAt: NOW - 40 * DAY,
      pooCreatedAt: NOW - 2 * DAY,
    });

    // 3. Date-locked toilet created 50 days ago unlocking 5 days from now
    seedToilet(sqlite, {
      slug: "future03",
      createdAt: NOW - 50 * DAY,
      lastActiveAt: NOW - 50 * DAY,
      unlockMode: "date",
      unlockAt: NOW + 5 * DAY,
      pooCreatedAt: NOW - 48 * DAY,
    });

    // 4. Date-locked toilet unlocked 7 days ago (still inside 14-day post-unlock grace!)
    seedToilet(sqlite, {
      slug: "grace004",
      createdAt: NOW - 50 * DAY,
      lastActiveAt: NOW - 50 * DAY,
      unlockMode: "date",
      unlockAt: NOW - 7 * DAY,
      pooCreatedAt: NOW - 45 * DAY,
    });

    // 5. Truly expired instant toilet (inactive 35 days)
    seedToilet(sqlite, {
      slug: "expire05",
      createdAt: NOW - 40 * DAY,
      lastActiveAt: NOW - 35 * DAY,
      pooCreatedAt: NOW - 35 * DAY,
    });

    // 6. Truly expired date-locked toilet (unlocked 20 days ago, inactive 35 days)
    seedToilet(sqlite, {
      slug: "expire06",
      createdAt: NOW - 60 * DAY,
      lastActiveAt: NOW - 35 * DAY,
      unlockMode: "date",
      unlockAt: NOW - 20 * DAY,
      pooCreatedAt: NOW - 40 * DAY,
    });

    const report = await sweepExpiredToilets(db, NOW, 50);
    expect(report.aborted).toBe(false);
    expect(report.deletedToilets).toBe(2);

    const remainingSlugs = (
      sqlite.prepare("SELECT slug FROM toilets ORDER BY slug").all() as Array<{ slug: string }>
    ).map((r) => r.slug);
    expect(remainingSlugs).toEqual(["fresh001", "future03", "grace004", "recentp2"]);

    // Verify all child rows for expired toilets were completely wiped while live ones stayed intact
    const remainingPoos = (
      sqlite.prepare("SELECT toilet_slug FROM poos ORDER BY toilet_slug").all() as Array<{ toilet_slug: string }>
    ).map((r) => r.toilet_slug);
    expect(remainingPoos).toEqual(["fresh001", "future03", "grace004", "recentp2"]);

    const expiredSessions = sqlite
      .prepare("SELECT COUNT(*) AS cnt FROM owner_sessions WHERE toilet_slug IN ('expire05', 'expire06')")
      .get() as { cnt: number };
    expect(expiredSessions.cnt).toBe(0);

    // Verify expired Google OAuth user_sessions are pruned while active ones stay untouched
    sqlite
      .prepare(
        "INSERT INTO users (id, provider, provider_sub, display_name, avatar_url, created_at, last_login_at) VALUES ('u_exp', 'google', 'sub_exp', 'Exp', NULL, ?, ?)",
      )
      .run(NOW - 40 * DAY, NOW - 40 * DAY);
    sqlite
      .prepare("INSERT INTO user_sessions (token_hash, user_id, created_at, expires_at) VALUES ('old_sess', 'u_exp', ?, ?)")
      .run(NOW - 40 * DAY, NOW - DAY);
    sqlite
      .prepare("INSERT INTO user_sessions (token_hash, user_id, created_at, expires_at) VALUES ('live_sess', 'u_exp', ?, ?)")
      .run(NOW - DAY, NOW + 29 * DAY);

    await sweepExpiredToilets(db, NOW, 50);
    const remainingUserSessions = (
      sqlite.prepare("SELECT token_hash FROM user_sessions").all() as Array<{ token_hash: string }>
    ).map((r) => r.token_hash);
    expect(remainingUserSessions).toEqual(["live_sess"]);
  });

  it("aborts safely when clock is corrupted or invalid (deletes 0 rows)", async () => {
    const { sqlite, db } = createTestDb();
    seedToilet(sqlite, { slug: "keepme01", createdAt: NOW - 90 * DAY, lastActiveAt: NOW - 90 * DAY });

    const r1 = await sweepExpiredToilets(db, 0);
    const r2 = await sweepExpiredToilets(db, 1_000_000);
    expect(r1.aborted).toBe(true);
    expect(r2.aborted).toBe(true);

    const count = (sqlite.prepare("SELECT COUNT(*) AS cnt FROM toilets").get() as { cnt: number }).cnt;
    expect(count).toBe(1);
  });

  it("rescues an inactive toilet when visited via GET before Cron runs (never deletes on read)", async () => {
    const { sqlite, db } = createTestDb();
    const realNow = Date.now();
    // Toilet sat inactive for 31 days — right before 03:00 UTC Cron!
    seedToilet(sqlite, {
      slug: "rescue01",
      createdAt: realNow - 40 * DAY,
      lastActiveAt: realNow - 31 * DAY,
      pooCreatedAt: realNow - 31 * DAY,
    });

    const waitPromises: Promise<unknown>[] = [];
    const ctx = {
      waitUntil(p: Promise<unknown>) {
        waitPromises.push(p);
      },
      passThroughOnException() {},
    } as unknown as ExecutionContext;
    const env = { DB: db, ASSETS: { async fetch() { return new Response("ok"); } } } as unknown as Env;

    const getRes = await worker.fetch(new Request("https://poomytoilet.longme.workers.dev/api/toilets/rescue01"), env, ctx);
    expect(getRes.status).toBe(200);
    await Promise.all(waitPromises);

    // Now Cron runs — toilet MUST survive because the visit rescued it!
    const report = await sweepExpiredToilets(db, realNow + 1000);
    expect(report.deletedToilets).toBe(0);
    const stillThere = sqlite.prepare("SELECT slug FROM toilets WHERE slug = 'rescue01'").get();
    expect(stillThere).toBeTruthy();
  });

  it("owner delete purges poos, sessions, slug rate limits, and toilet atomically", async () => {
    const { sqlite, db } = createTestDb();
    seedToilet(sqlite, { slug: "ownerdel", createdAt: NOW - DAY, lastActiveAt: NOW - DAY, pooCreatedAt: NOW });
    seedToilet(sqlite, { slug: "neighbor", createdAt: NOW - DAY, lastActiveAt: NOW - DAY, pooCreatedAt: NOW });

    await purgeToiletByOwner(db, "ownerdel");

    expect(sqlite.prepare("SELECT 1 FROM toilets WHERE slug = 'ownerdel'").get()).toBeUndefined();
    expect(sqlite.prepare("SELECT 1 FROM poos WHERE toilet_slug = 'ownerdel'").get()).toBeUndefined();
    expect(sqlite.prepare("SELECT 1 FROM owner_sessions WHERE toilet_slug = 'ownerdel'").get()).toBeUndefined();
    expect(sqlite.prepare("SELECT 1 FROM rate_limits WHERE bucket_key LIKE 'drop:ownerdel:%'").get()).toBeUndefined();
    expect(sqlite.prepare("SELECT 1 FROM rate_limits WHERE bucket_key LIKE 'drop_dev:ownerdel:%'").get()).toBeUndefined();

    // Neighbor completely untouched
    expect(sqlite.prepare("SELECT 1 FROM toilets WHERE slug = 'neighbor'").get()).toBeTruthy();
    expect(sqlite.prepare("SELECT 1 FROM poos WHERE toilet_slug = 'neighbor'").get()).toBeTruthy();
  });

  it("computes expiresAt cleanly and builds valid scannable QR matrices for full share URLs", () => {
    expect(
      computeExpiresAt({ createdAt: NOW, lastActiveAt: 0, unlockMode: "instant", unlockAt: null }),
    ).toBe(NOW + INACTIVE_TTL_MS);

    const futureUnlock = NOW + 45 * DAY;
    expect(
      computeExpiresAt({ createdAt: NOW, lastActiveAt: NOW, unlockMode: "date", unlockAt: futureUnlock }),
    ).toBe(futureUnlock + POST_UNLOCK_GRACE_MS);

    const qr = buildQrMatrix("https://poomytoilet.longme.workers.dev/t/veccr8ab");
    expect(qr.size).toBeGreaterThanOrEqual(25);
    let darkCount = 0;
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.get(r, c)) darkCount++;
      }
    }
    expect(darkCount).toBeGreaterThan(100);
    expect(darkCount).toBeLessThan(qr.size * qr.size);
  });
});
