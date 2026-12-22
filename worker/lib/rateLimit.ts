import { hashClientIp } from "./http";

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSec: number;
}

/**
 * Atomic SQLite fixed-window rate limiter using single-statement INSERT ... ON CONFLICT DO UPDATE ... RETURNING.
 * Eliminates TOCTOU race conditions under parallel bursts and halves D1 round-trips.
 */
export async function checkFixedBucketRateLimit(
  db: D1Database,
  bucketKey: string,
  limit: number,
  windowMs: number,
  nowMs = Date.now(),
): Promise<RateLimitDecision> {
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (bucket_key, count, window_start)
       VALUES (?, 1, ?)
       ON CONFLICT(bucket_key) DO UPDATE SET
         count = CASE
           WHEN (? - rate_limits.window_start) >= ? THEN 1
           ELSE MIN(rate_limits.count + 1, ? + 1)
         END,
         window_start = CASE
           WHEN (? - rate_limits.window_start) >= ? THEN excluded.window_start
           ELSE rate_limits.window_start
         END
       RETURNING count, window_start`,
    )
    .bind(bucketKey, nowMs, nowMs, windowMs, limit, nowMs, windowMs)
    .first<{ count: number; window_start: number }>();

  const count = Number(row?.count ?? 1);
  const windowStart = Number(row?.window_start ?? nowMs);

  if (count > limit) {
    const remainingMs = Math.max(1000, windowMs - (nowMs - windowStart));
    return { allowed: false, retryAfterSec: Math.ceil(remainingMs / 1000) };
  }

  return { allowed: true, retryAfterSec: 0 };
}

export async function checkRateLimit(
  db: D1Database,
  request: Request,
  env: Env,
  scope: string,
  limit: number,
  windowMs: number,
  nowMs = Date.now(),
): Promise<RateLimitDecision> {
  const ipHash = await hashClientIp(request, env, 24);
  const bucketKey = `${scope}:${ipHash}`;
  return checkFixedBucketRateLimit(db, bucketKey, limit, windowMs, nowMs);
}

export async function cleanupExpiredRateLimits(
  db: D1Database,
  olderThanMs = 2 * 60 * 60 * 1000,
  nowMs = Date.now(),
): Promise<void> {
  await db
    .prepare("DELETE FROM rate_limits WHERE window_start < ?")
    .bind(nowMs - olderThanMs)
    .run();
}
