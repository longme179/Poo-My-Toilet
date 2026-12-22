import { POOS_PER_PAGE, type BackdropType, type BowlStyle, type TopperType, type UnlockMode } from "@shared/catalog";
import type {
  CreateToiletResponse,
  MyToiletResponse,
  ToiletPublic,
  ToiletViewResponse,
} from "@shared/types";
import {
  computeExpiresAt,
  computeUnlockState,
  validateAuthPayload,
  validateCreateToilet,
  validateUpdateToilet,
} from "@shared/validation";
import {
  buildClearOwnerCookie,
  buildDeviceCookie,
  buildOwnerCookie,
  buildPreviewCookie,
  isRequestOwner,
  readDeviceTokenFromRequest,
  readOwnerTokenFromRequest,
  readUserSession,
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
import { errorJson, hashClientIp, json, readBoundedJson } from "../lib/http";
import {
  checkFixedBucketRateLimit,
  checkRateLimit,
  cleanupExpiredRateLimits,
} from "../lib/rateLimit";
import { buildPooListPage } from "./poos";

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
  creator_ip_hash: string | null;
  device_token_hash: string | null;
  owner_user_id: string | null;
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
    isAccountOwned: row.owner_user_id !== null,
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

export async function handleGetMyToilet(request: Request, env: Env): Promise<Response> {
  const user = await readUserSession(request, env.DB);
  if (user) {
    const row = await env.DB
      .prepare("SELECT * FROM toilets WHERE owner_user_id = ? LIMIT 1")
      .bind(user.id)
      .first<ToiletRow>();
    if (!row) return json({ toilet: null } satisfies MyToiletResponse);
    const pooCount = await countPoos(env.DB, row.slug);
    return json({ toilet: mapToiletPublic(row, pooCount, true) } satisfies MyToiletResponse);
  }

  const deviceToken = readDeviceTokenFromRequest(request);
  if (!deviceToken) {
    return json({ toilet: null } satisfies MyToiletResponse);
  }
  const deviceHash = await sha256Hex(deviceToken);
  const row = await env.DB
    .prepare("SELECT * FROM toilets WHERE device_token_hash = ? AND owner_user_id IS NULL ORDER BY created_at DESC LIMIT 1")
    .bind(deviceHash)
    .first<ToiletRow>();
  if (!row) {
    return json({ toilet: null } satisfies MyToiletResponse);
  }
  const pooCount = await countPoos(env.DB, row.slug);
  return json({ toilet: mapToiletPublic(row, pooCount, true) } satisfies MyToiletResponse);
}

export async function handleCreateToilet(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  const user = await readUserSession(request, env.DB);
  if (!user) {
    return errorJson(401, "AUTH_REQUIRED", "Sign in with Google to install your toilet!");
  }

  // Gentle shared-Wi-Fi burst guard (25/15m per IP + 5/15m per account) — never blocks cafés/schools!
  const [ipLimit, userLimit] = await Promise.all([
    checkRateLimit(env.DB, request, env, "create_toilet", 25, 15 * 60 * 1000),
    checkFixedBucketRateLimit(env.DB, `create_user:${user.id}`, 5, 15 * 60 * 1000),
  ]);
  if (!ipLimit.allowed || !userLimit.allowed) {
    const retryAfterSec = Math.max(ipLimit.retryAfterSec, userLimit.retryAfterSec);
    return errorJson(
      429,
      "RATE_LIMITED",
      "Too many toilets built recently. Give the plumber a break!",
      { retryAfterSec },
      { "Retry-After": String(retryAfterSec) },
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

  // Enforce 1 active toilet per Google account (fast pre-check + atomic UNIQUE INDEX below)
  const owned = await env.DB
    .prepare("SELECT slug FROM toilets WHERE owner_user_id = ? LIMIT 1")
    .bind(user.id)
    .first<{ slug: string }>();
  if (owned) {
    return errorJson(
      409,
      "TOILET_LIMIT_REACHED",
      "You already have an active toilet on this account. Delete it first to build a new one!",
      { existingSlug: owned.slug },
    );
  }

  const ipHash = await hashClientIp(request, env, 32);
  const existingDeviceToken = readDeviceTokenFromRequest(request);
  const deviceToken = existingDeviceToken ?? generateToken(32);
  const deviceTokenHash = await sha256Hex(deviceToken);
  const ownerToken = generateToken(32);
  const ownerTokenHash = await sha256Hex(ownerToken);
  const pinHash = input.pin ? await hashPin(input.pin) : null;

  // Atomically insert with DB-level UNIQUE enforcement on owner_user_id
  let slug = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateSlug(8);
    try {
      await env.DB
        .prepare(
          `INSERT INTO toilets (
            slug, owner_name, bowl_style, topper, backdrop,
            unlock_mode, unlock_at, unlock_count, force_unlocked, is_closed,
            owner_token_hash, pin_hash, created_at, last_active_at,
            creator_ip_hash, device_token_hash, owner_user_id
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          candidate,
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
          ipHash,
          deviceTokenHash,
          user.id,
        )
        .run();
      slug = candidate;
      break;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("UNIQUE constraint failed")) throw err;
      if (msg.includes("owner_user_id")) {
        const existing = await env.DB
          .prepare("SELECT slug FROM toilets WHERE owner_user_id = ? LIMIT 1")
          .bind(user.id)
          .first<{ slug: string }>();
        return errorJson(
          409,
          "TOILET_LIMIT_REACHED",
          "You already have an active toilet on this account. Delete it first to build a new one!",
          existing ? { existingSlug: existing.slug } : undefined,
        );
      }
      // Rare slug primary-key collision -> retry loop
    }
  }
  if (!slug) {
    return errorJson(500, "SLUG_COLLISION", "Could not allocate a unique toilet link");
  }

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
    creator_ip_hash: ipHash,
    device_token_hash: deviceTokenHash,
    owner_user_id: user.id,
  };

  console.log(
    JSON.stringify({
      event: "toilet_created",
      slug,
      unlockMode: input.unlockMode,
      accountOwned: true,
    }),
  );

  const payload: CreateToiletResponse = {
    slug,
    ownerToken: "", // Account-owned toilets use Google OAuth session, never exposing raw ownerToken
    toilet: mapToiletPublic(row, 0, true, nowMs),
  };

  return json(payload, 201, undefined, [
    buildDeviceCookie(request, deviceToken),
    buildPreviewCookie(request, slug, false),
  ]);
}

/** Combined single-request endpoint returning both toilet metadata + paged poos (cuts Worker calls & D1 reads in half!) */
export async function handleGetToiletView(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  slug: string,
): Promise<Response> {
  const row = await loadToiletRow(env.DB, slug);
  if (!row) return errorJson(404, "NOT_FOUND", "Toilet not found");

  const url = new URL(request.url);
  const rawPage = Number(url.searchParams.get("page") ?? "1");
  const requestedPage = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const rawSize = Number(url.searchParams.get("pageSize") ?? String(POOS_PER_PAGE));
  const pageSize =
    Number.isInteger(rawSize) && rawSize >= 1 ? Math.min(rawSize, POOS_PER_PAGE) : POOS_PER_PAGE;

  const nowMs = Date.now();
  ctx.waitUntil(touchToiletActivity(env.DB, slug, row.last_active_at || row.created_at, nowMs, false));

  const [pooCount, isOwner] = await Promise.all([
    countPoos(env.DB, slug),
    isRequestOwner(request, env.DB, row),
  ]);

  const { poos } = await buildPooListPage(env.DB, row, pooCount, isOwner, requestedPage, pageSize, nowMs);
  const effectiveRow: ToiletRow = {
    ...row,
    last_active_at: Math.max(row.last_active_at || 0, row.created_at, nowMs),
  };

  const payload: ToiletViewResponse = {
    toilet: mapToiletPublic(effectiveRow, pooCount, isOwner, nowMs),
    poos,
  };
  return json(payload);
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
  const statements: D1PreparedStatement[] = [
    env.DB.prepare(`UPDATE toilets SET ${sets.join(", ")} WHERE slug = ?`).bind(...binds),
  ];

  // Revoke all other PIN sessions whenever the owner updates their Recovery PIN
  if (patch.pin !== undefined) {
    const callerToken = readOwnerTokenFromRequest(request, slug);
    if (callerToken) {
      const callerHash = await sha256Hex(callerToken);
      statements.push(
        env.DB
          .prepare("DELETE FROM owner_sessions WHERE toilet_slug = ? AND token_hash != ?")
          .bind(slug, callerHash),
      );
    } else {
      statements.push(env.DB.prepare("DELETE FROM owner_sessions WHERE toilet_slug = ?").bind(slug));
    }
  }
  await env.DB.batch(statements);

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
    undefined,
    [buildClearOwnerCookie(request, slug), buildPreviewCookie(request, slug, false)],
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

  // Account owner unlock path (exits Preview-as-Friend cleanly for Google OAuth owners)
  if (validated.value.useAccount) {
    const user = await readUserSession(request, env.DB);
    if (!user || !row.owner_user_id || user.id !== row.owner_user_id) {
      return errorJson(401, "ACCOUNT_NOT_OWNER", "Sign in with the Google account that owns this toilet");
    }
    const pooCount = await countPoos(env.DB, slug);
    return json(
      { authenticated: true, toilet: mapToiletPublic(row, pooCount, true) },
      200,
      undefined,
      [buildPreviewCookie(request, slug, false)],
    );
  }

  // Account-owned toilets only unlock via Google OAuth session, never legacy device/token/PIN
  if (row.owner_user_id) {
    return errorJson(401, "ACCOUNT_NOT_OWNER", "Sign in with the Google account that owns this toilet");
  }

  // Throttle legacy token & device auth attempts to prevent unthrottled D1 hammering
  if (validated.value.useDevice || validated.value.ownerToken) {
    const authLimit = await checkRateLimit(env.DB, request, env, `auth:${slug}`, 20, 15 * 60 * 1000);
    if (!authLimit.allowed) {
      return errorJson(
        429,
        "RATE_LIMITED",
        "Too many sign-in attempts. Try again later.",
        { retryAfterSec: authLimit.retryAfterSec },
        { "Retry-After": String(authLimit.retryAfterSec) },
      );
    }
  }

  // Passwordless Device Auto-Unlock path (e.g. exiting Preview-as-Friend on creator's own device)
  if (validated.value.useDevice) {
    const deviceToken = readDeviceTokenFromRequest(request);
    if (!deviceToken || !row.device_token_hash) {
      return errorJson(401, "DEVICE_NOT_RECOGNIZED", "This device is not linked to this toilet");
    }
    const deviceHash = await sha256Hex(deviceToken);
    if (!constantTimeEqualHex(deviceHash, row.device_token_hash)) {
      return errorJson(401, "DEVICE_NOT_RECOGNIZED", "This device is not linked to this toilet");
    }
    const pooCount = await countPoos(env.DB, slug);
    return json(
      { authenticated: true, toilet: mapToiletPublic(row, pooCount, true) },
      200,
      undefined,
      [buildPreviewCookie(request, slug, false)],
    );
  }

  if (validated.value.ownerToken) {
    const hash = await sha256Hex(validated.value.ownerToken);
    if (!constantTimeEqualHex(hash, row.owner_token_hash)) {
      return errorJson(401, "INVALID_KEY", "Invalid Golden Plunger key");
    }
    const pooCount = await countPoos(env.DB, slug);
    return json(
      { authenticated: true, toilet: mapToiletPublic(row, pooCount, true) },
      200,
      undefined,
      [buildOwnerCookie(request, slug, validated.value.ownerToken), buildPreviewCookie(request, slug, false)],
    );
  }

  // Recovery PIN path — dual-layer rate limit: per-IP (5/15m) + global per-slug (15/1h)
  if (!row.pin_hash) {
    return errorJson(400, "NO_PIN_SET", "This toilet does not have a Recovery PIN set");
  }

  const [ipLimit, slugLimit] = await Promise.all([
    checkRateLimit(env.DB, request, env, `pin:${slug}`, 5, 15 * 60 * 1000),
    checkFixedBucketRateLimit(env.DB, `pin_slug:${slug}`, 15, 60 * 60 * 1000),
  ]);
  if (!ipLimit.allowed || !slugLimit.allowed) {
    const retryAfterSec = Math.max(ipLimit.retryAfterSec, slugLimit.retryAfterSec);
    return errorJson(
      429,
      "RATE_LIMITED",
      "Too many PIN attempts. Try again later.",
      { retryAfterSec },
      { "Retry-After": String(retryAfterSec) },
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
    undefined,
    [buildOwnerCookie(request, slug, sessionToken), buildPreviewCookie(request, slug, false)],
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
    undefined,
    [buildClearOwnerCookie(request, slug), buildPreviewCookie(request, slug, true)],
  );
}
