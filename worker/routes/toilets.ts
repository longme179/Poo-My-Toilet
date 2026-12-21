import type { BackdropType, BowlStyle, TopperType, UnlockMode } from "@shared/catalog";
import type { CreateToiletResponse, ToiletPublic } from "@shared/types";
import {
  computeExpiresAt,
  computeUnlockState,
  validateAuthPayload,
  validateCreateToilet,
  validateUpdateToilet,
} from "@shared/validation";
import {
  buildClearOwnerCookie,
  buildOwnerCookie,
  isRequestOwner,
  readOwnerTokenFromRequest,
} from "../lib/auth";
import {
  constantTimeEqualHex,
  generateSlug,
  generateToken,
  hashPin,
  sha256Hex,
  verifyPin,
} from "../lib/crypto";
import { purgeToiletByOwner, touchToiletActivity } from "../lib/expiry";
import { errorJson, json, readBoundedJson } from "../lib/http";
import { checkRateLimit, cleanupExpiredRateLimits } from "../lib/rateLimit";

export interface ToiletRow {
  slug: string;
  owner_name: string;
  bowl_style: BowlStyle;
  topper: TopperType;
  backdrop: BackdropType;
  unlock_mode: UnlockMode;
  unlock_at: number | null;
  unlock_count: number | null;
  force_unlocked: number;
  is_closed: number;
  owner_token_hash: string;
  pin_hash: string | null;
  created_at: number;
  last_active_at: number;
}

export function mapToiletPublic(
  row: ToiletRow,
  pooCount: number,
  isOwner: boolean,
  nowMs = Date.now(),
): ToiletPublic {
  const effectiveLastActive = Math.max(row.created_at, row.last_active_at || 0);
  const unlockState = computeUnlockState(
    {
      unlockMode: row.unlock_mode,
      unlockAt: row.unlock_at,
      unlockCount: row.unlock_count,
      forceUnlocked: row.force_unlocked === 1,
    },
    pooCount,
    nowMs,
  );
  const expiresAt = computeExpiresAt({
    createdAt: row.created_at,
    lastActiveAt: effectiveLastActive,
    unlockMode: row.unlock_mode,
    unlockAt: row.unlock_at,
  });
  return {
    slug: row.slug,
    ownerName: row.owner_name,
    bowlStyle: row.bowl_style,
    topper: row.topper,
    backdrop: row.backdrop,
    unlockMode: row.unlock_mode,
    unlockAt: row.unlock_at,
    unlockCount: row.unlock_count,
    forceUnlocked: row.force_unlocked === 1,
    isClosed: row.is_closed === 1,
    hasPin: row.pin_hash !== null,
    isOwner,
    pooCount,
    unlockState,
    createdAt: row.created_at,
    lastActiveAt: effectiveLastActive,
    expiresAt,
  };
}

export async function loadToiletRow(db: D1Database, slug: string): Promise<ToiletRow | null> {
  return db
    .prepare("SELECT * FROM toilets WHERE slug = ?")
    .bind(slug)
    .first<ToiletRow>();
}

export async function countPoos(db: D1Database, slug: string): Promise<number> {
  const row = await db
    .prepare("SELECT COUNT(*) AS cnt FROM poos WHERE toilet_slug = ?")
    .bind(slug)
    .first<{ cnt: number }>();
  return Number(row?.cnt ?? 0);
}

export async function handleCreateToilet(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  const limit = await checkRateLimit(env.DB, request, "create_toilet", 5, 60 * 60 * 1000);
  if (!limit.allowed) {
    return errorJson(
      429,
      "RATE_LIMITED",
      "Too many toilets built recently. Give the plumber a break!",
      { retryAfterSec: limit.retryAfterSec },
      { "Retry-After": String(limit.retryAfterSec) },
    );
  }

  const parsed = await readBoundedJson(request);
  if (!parsed.ok) return parsed.response;

  const nowMs = Date.now();
  const validated = validateCreateToilet(parsed.data, nowMs);
  if (!validated.ok) {
    return errorJson(400, validated.code, validated.error);
  }
  const input = validated.value;

  const ownerToken = generateToken(32);
  const ownerTokenHash = await sha256Hex(ownerToken);
  const pinHash = input.pin ? await hashPin(input.pin) : null;

  // Retry slug generation on rare collision
  let slug = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateSlug(8);
    const existing = await env.DB
      .prepare("SELECT 1 AS ok FROM toilets WHERE slug = ?")
      .bind(candidate)
      .first<{ ok: number }>();
    if (!existing) {
      slug = candidate;
      break;
    }
  }
  if (!slug) {
    return errorJson(500, "SLUG_COLLISION", "Could not allocate a unique toilet link");
  }

  await env.DB
    .prepare(
      `INSERT INTO toilets (
        slug, owner_name, bowl_style, topper, backdrop,
        unlock_mode, unlock_at, unlock_count, force_unlocked, is_closed,
        owner_token_hash, pin_hash, created_at, last_active_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`,
    )
    .bind(
      slug,
      input.ownerName,
      input.bowlStyle,
      input.topper,
      input.backdrop,
      input.unlockMode,
      input.unlockAt ?? null,
      input.unlockCount ?? null,
      ownerTokenHash,
      pinHash,
      nowMs,
      nowMs,
    )
    .run();

  ctx.waitUntil(cleanupExpiredRateLimits(env.DB, 2 * 60 * 60 * 1000, nowMs));

  const row: ToiletRow = {
    slug,
    owner_name: input.ownerName,
    bowl_style: input.bowlStyle,
    topper: input.topper,
    backdrop: input.backdrop,
    unlock_mode: input.unlockMode,
    unlock_at: input.unlockAt ?? null,
    unlock_count: input.unlockCount ?? null,
    force_unlocked: 0,
    is_closed: 0,
    owner_token_hash: ownerTokenHash,
    pin_hash: pinHash,
    created_at: nowMs,
    last_active_at: nowMs,
  };

  console.log(
    JSON.stringify({
      event: "toilet_created",
      slug,
      unlockMode: input.unlockMode,
      hasPin: pinHash !== null,
    }),
  );

  const payload: CreateToiletResponse = {
    slug,
    ownerToken,
    toilet: mapToiletPublic(row, 0, true, nowMs),
  };

  return json(payload, 201, {
    "Set-Cookie": buildOwnerCookie(request, slug, ownerToken),
  });
}

export async function handleGetToilet(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  slug: string,
): Promise<Response> {
  const row = await loadToiletRow(env.DB, slug);
  if (!row) {
    return errorJson(404, "NOT_FOUND", "Toilet not found");
  }
  const nowMs = Date.now();
  // SPA visits refresh last_active_at (1h throttle) so active toilets are rescued before Cron
  ctx.waitUntil(touchToiletActivity(env.DB, slug, row.last_active_at || row.created_at, nowMs, false));
  const [pooCount, isOwner] = await Promise.all([
    countPoos(env.DB, slug),
    isRequestOwner(request, env.DB, row),
  ]);
  const effectiveRow: ToiletRow = {
    ...row,
    last_active_at: Math.max(row.last_active_at || 0, row.created_at, nowMs),
  };
  return json(mapToiletPublic(effectiveRow, pooCount, isOwner, nowMs));
}

export async function handleUpdateToilet(
  request: Request,
  env: Env,
  slug: string,
): Promise<Response> {
  const row = await loadToiletRow(env.DB, slug);
  if (!row) return errorJson(404, "NOT_FOUND", "Toilet not found");

  const owner = await isRequestOwner(request, env.DB, row);
  if (!owner) return errorJson(403, "FORBIDDEN", "Owner plunger key required");

  const parsed = await readBoundedJson(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateUpdateToilet(parsed.data);
  if (!validated.ok) return errorJson(400, validated.code, validated.error);
  const patch = validated.value;

  const sets: string[] = [];
  const binds: unknown[] = [];

  if (patch.isClosed !== undefined) {
    sets.push("is_closed = ?");
    binds.push(patch.isClosed ? 1 : 0);
  }
  if (patch.forceUnlocked !== undefined) {
    sets.push("force_unlocked = ?");
    binds.push(patch.forceUnlocked ? 1 : 0);
  }
  if (patch.bowlStyle !== undefined) {
    sets.push("bowl_style = ?");
    binds.push(patch.bowlStyle);
  }
  if (patch.topper !== undefined) {
    sets.push("topper = ?");
    binds.push(patch.topper);
  }
  if (patch.backdrop !== undefined) {
    sets.push("backdrop = ?");
    binds.push(patch.backdrop);
  }
  if (patch.pin !== undefined) {
    sets.push("pin_hash = ?");
    binds.push(await hashPin(patch.pin));
  }

  sets.push("last_active_at = MAX(COALESCE(last_active_at, 0), ?)");
  binds.push(Date.now());
  binds.push(slug);
  await env.DB
    .prepare(`UPDATE toilets SET ${sets.join(", ")} WHERE slug = ?`)
    .bind(...binds)
    .run();

  const updated = await loadToiletRow(env.DB, slug);
  if (!updated) return errorJson(404, "NOT_FOUND", "Toilet not found");
  const pooCount = await countPoos(env.DB, slug);

  console.log(JSON.stringify({ event: "toilet_updated", slug, fields: Object.keys(patch) }));
  return json(mapToiletPublic(updated, pooCount, true));
}

export async function handleDeleteToilet(
  request: Request,
  env: Env,
  slug: string,
): Promise<Response> {
  const row = await loadToiletRow(env.DB, slug);
  if (!row) return errorJson(404, "NOT_FOUND", "Toilet not found");

  const owner = await isRequestOwner(request, env.DB, row);
  if (!owner) return errorJson(403, "FORBIDDEN", "Owner plunger key required");

  await purgeToiletByOwner(env.DB, slug);

  console.log(JSON.stringify({ event: "toilet_deleted", slug }));
  return json(
    { deleted: true },
    200,
    { "Set-Cookie": buildClearOwnerCookie(request, slug) },
  );
}

export async function handleOwnerAuth(
  request: Request,
  env: Env,
  slug: string,
): Promise<Response> {
  const row = await loadToiletRow(env.DB, slug);
  if (!row) return errorJson(404, "NOT_FOUND", "Toilet not found");

  const parsed = await readBoundedJson(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateAuthPayload(parsed.data);
  if (!validated.ok) return errorJson(400, validated.code, validated.error);

  if (validated.value.ownerToken) {
    const hash = await sha256Hex(validated.value.ownerToken);
    if (!constantTimeEqualHex(hash, row.owner_token_hash)) {
      return errorJson(401, "INVALID_KEY", "Invalid Golden Plunger key");
    }
    const pooCount = await countPoos(env.DB, slug);
    return json(
      { authenticated: true, toilet: mapToiletPublic(row, pooCount, true) },
      200,
      { "Set-Cookie": buildOwnerCookie(request, slug, validated.value.ownerToken) },
    );
  }

  // Recovery PIN path (strictly rate-limited)
  if (!row.pin_hash) {
    return errorJson(400, "NO_PIN_SET", "This toilet does not have a Recovery PIN set");
  }

  const limit = await checkRateLimit(env.DB, request, `pin:${slug}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return errorJson(
      429,
      "RATE_LIMITED",
      "Too many PIN attempts. Try again later.",
      { retryAfterSec: limit.retryAfterSec },
      { "Retry-After": String(limit.retryAfterSec) },
    );
  }

  const valid = await verifyPin(validated.value.pin ?? "", row.pin_hash);
  if (!valid) {
    return errorJson(401, "INVALID_PIN", "Incorrect recovery PIN");
  }

  // Issue a new session token without rotating the original Golden Plunger Key
  const sessionToken = generateToken(32);
  const sessionHash = await sha256Hex(sessionToken);
  await env.DB
    .prepare("INSERT INTO owner_sessions (token_hash, toilet_slug, created_at) VALUES (?, ?, ?)")
    .bind(sessionHash, slug, Date.now())
    .run();

  const pooCount = await countPoos(env.DB, slug);
  console.log(JSON.stringify({ event: "owner_pin_login", slug }));

  return json(
    { authenticated: true, toilet: mapToiletPublic(row, pooCount, true) },
    200,
    { "Set-Cookie": buildOwnerCookie(request, slug, sessionToken) },
  );
}

export async function handleOwnerLogout(
  request: Request,
  env: Env,
  slug: string,
): Promise<Response> {
  const token = readOwnerTokenFromRequest(request, slug);
  if (token) {
    const hash = await sha256Hex(token);
    await env.DB
      .prepare("DELETE FROM owner_sessions WHERE token_hash = ? AND toilet_slug = ?")
      .bind(hash, slug)
      .run();
  }
  return json(
    { authenticated: false },
    200,
    { "Set-Cookie": buildClearOwnerCookie(request, slug) },
  );
}
