import { sha256Hex } from "./crypto";
import { getClientIp } from "./http";

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSec: number;
}

export async function checkRateLimit(
  db: D1Database,
  request: Request,
  scope: string,
  limit: number,
  windowMs: number,
  nowMs = Date.now(),
): Promise<RateLimitDecision> {
  const ipHash = (await sha256Hex(`pmt-ip:${getClientIp(request)}`)).slice(0, 24);
  const bucketKey = `${scope}:${ipHash}`;

  const row = await db
    .prepare("SELECT count, window_start FROM rate_limits WHERE bucket_key = ?")
    .bind(bucketKey)
    .first<{ count: number; window_start: number }>();

  if (!row || nowMs - row.window_start >= windowMs) {
    await db
      .prepare(
        "INSERT INTO rate_limits (bucket_key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(bucket_key) DO UPDATE SET count = 1, window_start = excluded.window_start",
      )
      .bind(bucketKey, nowMs)
      .run();
    return { allowed: true, retryAfterSec: 0 };
  }

  if (row.count >= limit) {
    const remainingMs = Math.max(1000, windowMs - (nowMs - row.window_start));
    return { allowed: false, retryAfterSec: Math.ceil(remainingMs / 1000) };
  }

  await db
    .prepare("UPDATE rate_limits SET count = count + 1 WHERE bucket_key = ?")
    .bind(bucketKey)
    .run();

  return { allowed: true, retryAfterSec: 0 };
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
