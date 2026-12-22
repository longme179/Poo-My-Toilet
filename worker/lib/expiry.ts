import {
  INACTIVE_TTL_MS,
  MIN_VALID_EPOCH_MS,
  OWNER_SESSION_TTL_MS,
  POST_UNLOCK_GRACE_MS,
} from "@shared/catalog";
import { isValidSlug } from "./auth";

const TOUCH_THROTTLE_MS = 60 * 60 * 1000; // At most 1 read-triggered D1 touch per hour

export interface SweepReport {
  aborted: boolean;
  candidateCount: number;
  deletedToilets: number;
  skippedActive: number;
  deletedRateLimits: number;
}

/** Atomically purge a toilet and every dependent record on explicit owner delete */
export async function purgeToiletByOwner(db: D1Database, slug: string): Promise<void> {
  if (!isValidSlug(slug)) return;
  await db.batch([
    db.prepare("DELETE FROM poos WHERE toilet_slug = ?").bind(slug),
    db.prepare("DELETE FROM owner_sessions WHERE toilet_slug = ?").bind(slug),
    db
      .prepare(
        "DELETE FROM rate_limits WHERE bucket_key LIKE ? OR bucket_key LIKE ? OR bucket_key LIKE ? OR bucket_key LIKE ? OR bucket_key = ?",
      )
      .bind(`drop:${slug}:%`, `drop_dev:${slug}:%`, `pin:${slug}:%`, `auth:${slug}:%`, `pin_slug:${slug}`),
    db.prepare("DELETE FROM toilets WHERE slug = ?").bind(slug),
  ]);
}

/** Refresh last_active_at safely (monotonic MAX, throttled for read traffic) */
export async function touchToiletActivity(
  db: D1Database,
  slug: string,
  currentLastActiveAt: number,
  nowMs = Date.now(),
  force = false,
): Promise<void> {
  if (!Number.isFinite(nowMs) || nowMs < MIN_VALID_EPOCH_MS) return;
  if (!force && currentLastActiveAt > 0 && nowMs - currentLastActiveAt < TOUCH_THROTTLE_MS) {
    return;
  }
  await db
    .prepare("UPDATE toilets SET last_active_at = MAX(COALESCE(last_active_at, 0), ?) WHERE slug = ?")
    .bind(nowMs, slug)
    .run();
}

/**
 * Daily Cron cleanup with multi-layer data-safety guards:
 * 1. Aborts immediately on invalid/skewed clock (< MIN_VALID_EPOCH_MS).
 * 2. Never deletes any toilet with recent created_at, last_active_at, or latest poo.
 * 3. Protects Date-locked toilets until unlock_at + 14 days grace.
 * 4. Conditional DELETE re-verifies all invariants atomically against concurrent writes;
 *    child rows are ONLY purged with `AND NOT EXISTS (SELECT 1 FROM toilets WHERE slug = ?)`.
 */
export async function sweepExpiredToilets(
  db: D1Database,
  nowMs = Date.now(),
  batchSize = 50,
): Promise<SweepReport> {
  if (!Number.isFinite(nowMs) || nowMs < MIN_VALID_EPOCH_MS) {
    console.error(JSON.stringify({ event: "cron_cleanup_aborted_bad_clock", nowMs }));
    return {
      aborted: true,
      candidateCount: 0,
      deletedToilets: 0,
      skippedActive: 0,
      deletedRateLimits: 0,
    };
  }

  const inactiveCutoff = nowMs - INACTIVE_TTL_MS;
  const safeLimit = Math.max(1, Math.min(100, Math.floor(batchSize)));

  const { results } = await db
    .prepare(
      `SELECT slug FROM toilets
       WHERE created_at > 0
         AND created_at <= ?
         AND MAX(COALESCE(last_active_at, 0), created_at) <= ?
         AND (unlock_mode != 'date' OR unlock_at IS NULL OR unlock_at + ? <= ?)
         AND COALESCE((SELECT MAX(created_at) FROM poos WHERE toilet_slug = toilets.slug), 0) <= ?
       ORDER BY MAX(COALESCE(last_active_at, 0), created_at) ASC
       LIMIT ?`,
    )
    .bind(inactiveCutoff, inactiveCutoff, POST_UNLOCK_GRACE_MS, nowMs, inactiveCutoff, safeLimit)
    .all<{ slug: string }>();

  const candidates = results ?? [];
  let deletedToilets = 0;
  let skippedActive = 0;

  for (const row of candidates) {
    if (!isValidSlug(row.slug)) continue;

    // Re-check EVERY safety invariant inside the conditional DELETE to prevent race loss
    const delToilet = await db
      .prepare(
        `DELETE FROM toilets
         WHERE slug = ?
           AND created_at > 0
           AND created_at <= ?
           AND MAX(COALESCE(last_active_at, 0), created_at) <= ?
           AND (unlock_mode != 'date' OR unlock_at IS NULL OR unlock_at + ? <= ?)
           AND COALESCE((SELECT MAX(created_at) FROM poos WHERE toilet_slug = toilets.slug), 0) <= ?`,
      )
      .bind(row.slug, inactiveCutoff, inactiveCutoff, POST_UNLOCK_GRACE_MS, nowMs, inactiveCutoff)
      .run();

    if ((delToilet.meta?.changes ?? 0) === 1) {
      deletedToilets++;
      // Defensive NOT EXISTS guarantees child poos of any live toilet can NEVER be touched
      await db.batch([
        db
          .prepare(
            "DELETE FROM poos WHERE toilet_slug = ? AND NOT EXISTS (SELECT 1 FROM toilets WHERE slug = ?)",
          )
          .bind(row.slug, row.slug),
        db
          .prepare(
            "DELETE FROM owner_sessions WHERE toilet_slug = ? AND NOT EXISTS (SELECT 1 FROM toilets WHERE slug = ?)",
          )
          .bind(row.slug, row.slug),
        db
          .prepare(
            "DELETE FROM rate_limits WHERE (bucket_key LIKE ? OR bucket_key LIKE ? OR bucket_key LIKE ? OR bucket_key LIKE ? OR bucket_key = ?) AND NOT EXISTS (SELECT 1 FROM toilets WHERE slug = ?)",
          )
          .bind(
            `drop:${row.slug}:%`,
            `drop_dev:${row.slug}:%`,
            `pin:${row.slug}:%`,
            `auth:${row.slug}:%`,
            `pin_slug:${row.slug}`,
            row.slug,
          ),
      ]);
    } else {
      skippedActive++;
    }
  }

  // Clean expired rate limits (>2h) and any stray orphan child rows
  const rlRes = await db
    .prepare("DELETE FROM rate_limits WHERE window_start < ?")
    .bind(nowMs - 2 * 60 * 60 * 1000)
    .run();

  await db.batch([
    db.prepare("DELETE FROM poos WHERE NOT EXISTS (SELECT 1 FROM toilets WHERE slug = poos.toilet_slug)"),
    db
      .prepare(
        "DELETE FROM owner_sessions WHERE created_at < ? OR NOT EXISTS (SELECT 1 FROM toilets WHERE slug = owner_sessions.toilet_slug)",
      )
      .bind(nowMs - OWNER_SESSION_TTL_MS),
    db.prepare("DELETE FROM user_sessions WHERE expires_at < ?").bind(nowMs),
  ]);

  const report: SweepReport = {
    aborted: false,
    candidateCount: candidates.length,
    deletedToilets,
    skippedActive,
    deletedRateLimits: Number(rlRes.meta?.changes ?? 0),
  };
  console.log(JSON.stringify({ event: "cron_cleanup", ...report }));
  return report;
}
