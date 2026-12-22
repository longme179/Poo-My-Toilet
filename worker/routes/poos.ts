import { MAX_POOS_PER_TOILET, POOS_PER_PAGE, type GarnishType, type PooType } from "@shared/catalog";
import type { DropPooResponse, PooListResponse, PooPublic, UnlockState } from "@shared/types";
import { computeUnlockState, validateDropPoo } from "@shared/validation";
import {
  buildDeviceCookie,
  isRequestOwner,
  readDeviceTokenFromRequest,
} from "../lib/auth";
import { generatePooId, generateSlotSeed, generateToken, sha256Hex } from "../lib/crypto";
import { errorJson, json, readBoundedJson } from "../lib/http";
import { checkFixedBucketRateLimit, checkRateLimit } from "../lib/rateLimit";
import { countPoos, loadToiletRow, type ToiletRow } from "./toilets";

interface PooRow {
  id: string;
  toilet_slug: string;
  poo_type: PooType;
  garnish: GarnishType;
  sender_name: string;
  is_anonymous: number;
  is_secret: number;
  message: string;
  slot_seed: number;
  created_at: number;
}

function redactPoo(row: PooRow, unlockState: UnlockState, isOwner: boolean): PooPublic {
  let visibility: PooPublic["visibility"];
  let message: string | null;

  if (!unlockState.isUnlocked) {
    visibility = "time_locked";
    message = null;
  } else if (!isOwner) {
    visibility = "owner_only";
    message = null;
  } else {
    visibility = "readable";
    message = row.message;
  }

  return {
    id: row.id,
    pooType: row.poo_type,
    garnish: row.garnish,
    senderName: row.is_anonymous === 1 ? "" : row.sender_name,
    isAnonymous: row.is_anonymous === 1,
    isSecret: true,
    visibility,
    message,
    slotSeed: row.slot_seed,
    createdAt: row.created_at,
  };
}

export async function buildPooListPage(
  db: D1Database,
  toilet: ToiletRow,
  totalCount: number,
  isOwner: boolean,
  requestedPage: number,
  pageSize: number,
  nowMs = Date.now(),
): Promise<{ poos: PooListResponse; unlockState: UnlockState }> {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const offset = (page - 1) * pageSize;

  const { results } = await db
    .prepare(
      "SELECT * FROM poos WHERE toilet_slug = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
    )
    .bind(toilet.slug, pageSize, offset)
    .all<PooRow>();

  const unlockState = computeUnlockState(
    {
      unlockMode: toilet.unlock_mode,
      unlockAt: toilet.unlock_at,
      unlockCount: toilet.unlock_count,
      forceUnlocked: toilet.force_unlocked === 1,
    },
    totalCount,
    nowMs,
  );

  const items = (results ?? []).map((row) => redactPoo(row, unlockState, isOwner));
  return {
    unlockState,
    poos: {
      items,
      page,
      pageSize,
      totalCount,
      totalPages,
      unlockState,
      isOwner,
    },
  };
}

export async function handleListPoos(
  request: Request,
  env: Env,
  slug: string,
): Promise<Response> {
  const toilet = await loadToiletRow(env.DB, slug);
  if (!toilet) return errorJson(404, "NOT_FOUND", "Toilet not found");

  const url = new URL(request.url);
  const rawPage = Number(url.searchParams.get("page") ?? "1");
  const requestedPage = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const rawSize = Number(url.searchParams.get("pageSize") ?? String(POOS_PER_PAGE));
  const pageSize =
    Number.isInteger(rawSize) && rawSize >= 1 ? Math.min(rawSize, POOS_PER_PAGE) : POOS_PER_PAGE;

  const [totalCount, isOwner] = await Promise.all([
    countPoos(env.DB, slug),
    isRequestOwner(request, env.DB, toilet),
  ]);

  const { poos } = await buildPooListPage(env.DB, toilet, totalCount, isOwner, requestedPage, pageSize);
  return json(poos);
}

export async function handleDropPoo(
  request: Request,
  env: Env,
  slug: string,
): Promise<Response> {
  const toilet = await loadToiletRow(env.DB, slug);
  if (!toilet) return errorJson(404, "NOT_FOUND", "Toilet not found");

  if (toilet.is_closed === 1) {
    return errorJson(403, "STALL_CLOSED", "This stall door is locked! No new poos right now.");
  }

  const parsed = await readBoundedJson(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateDropPoo(parsed.data);
  if (!validated.ok) return errorJson(400, validated.code, validated.error);
  const input = validated.value;

  // Shared-Wi-Fi-friendly dual rate limit:
  // - Per-device (HttpOnly pmt_device): 3 drops/10m per toilet, 8/10m globally (stops 1 phone spamming)
  // - Per-IP safety net: 25 drops/10m per toilet, 60/10m globally (lets whole café/classroom drop freely!)
  const existingDeviceToken = readDeviceTokenFromRequest(request);
  const deviceToken = existingDeviceToken ?? generateToken(32);
  const deviceKey = (await sha256Hex(deviceToken)).slice(0, 24);

  const [devToiletLimit, devGlobalLimit, ipToiletLimit, ipGlobalLimit] = await Promise.all([
    checkFixedBucketRateLimit(env.DB, `drop_dev:${slug}:${deviceKey}`, 3, 10 * 60 * 1000),
    checkFixedBucketRateLimit(env.DB, `drop_dev_global:${deviceKey}`, 8, 10 * 60 * 1000),
    checkRateLimit(env.DB, request, env, `drop:${slug}`, 25, 10 * 60 * 1000),
    checkRateLimit(env.DB, request, env, "drop_global", 60, 10 * 60 * 1000),
  ]);

  if (!devToiletLimit.allowed || !ipToiletLimit.allowed) {
    const retryAfterSec = Math.max(devToiletLimit.retryAfterSec, ipToiletLimit.retryAfterSec);
    return errorJson(
      429,
      "RATE_LIMITED",
      "Whoa, drink some water! You already dropped 3 poos here recently.",
      { retryAfterSec },
      { "Retry-After": String(retryAfterSec) },
    );
  }
  if (!devGlobalLimit.allowed || !ipGlobalLimit.allowed) {
    const retryAfterSec = Math.max(devGlobalLimit.retryAfterSec, ipGlobalLimit.retryAfterSec);
    return errorJson(
      429,
      "RATE_LIMITED",
      "Too many poos in 10 minutes! Take a breather.",
      { retryAfterSec },
      { "Retry-After": String(retryAfterSec) },
    );
  }

  const nowMs = Date.now();
  const id = generatePooId();
  const slotSeed = generateSlotSeed();

  // Atomically enforce MAX_POOS_PER_TOILET (500) at the DB level without TOCTOU races
  const insertRes = await env.DB
    .prepare(
      `INSERT INTO poos (
        id, toilet_slug, poo_type, garnish, sender_name,
        is_anonymous, is_secret, message, slot_seed, created_at
      )
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM poos WHERE toilet_slug = ?) < ?`,
    )
    .bind(
      id,
      slug,
      input.pooType,
      input.garnish,
      input.senderName,
      input.isAnonymous ? 1 : 0,
      1,
      input.message,
      slotSeed,
      nowMs,
      slug,
      MAX_POOS_PER_TOILET,
    )
    .run();

  if ((insertRes.meta?.changes ?? 0) === 0) {
    return errorJson(
      409,
      "TOILET_FULL",
      `This toilet is completely full (${MAX_POOS_PER_TOILET} drops max)! Ask the owner to flush some space.`,
    );
  }

  await env.DB
    .prepare(
      "UPDATE toilets SET last_active_at = MAX(COALESCE(last_active_at, 0), ?) WHERE slug = ?",
    )
    .bind(nowMs, slug)
    .run();

  const [pooCount, isOwner] = await Promise.all([
    countPoos(env.DB, slug),
    isRequestOwner(request, env.DB, toilet),
  ]);

  const unlockState = computeUnlockState(
    {
      unlockMode: toilet.unlock_mode,
      unlockAt: toilet.unlock_at,
      unlockCount: toilet.unlock_count,
      forceUnlocked: toilet.force_unlocked === 1,
    },
    pooCount,
    nowMs,
  );

  const row: PooRow = {
    id,
    toilet_slug: slug,
    poo_type: input.pooType,
    garnish: input.garnish,
    sender_name: input.senderName,
    is_anonymous: input.isAnonymous ? 1 : 0,
    is_secret: 1,
    message: input.message,
    slot_seed: slotSeed,
    created_at: nowMs,
  };

  console.log(JSON.stringify({ event: "poo_dropped", slug, pooType: input.pooType, pooCount }));

  const payload: DropPooResponse = {
    poo: redactPoo(row, unlockState, isOwner),
    pooCount,
    unlockState,
  };
  const cookies = existingDeviceToken ? undefined : [buildDeviceCookie(request, deviceToken)];
  return json(payload, 201, undefined, cookies);
}

export async function handleDeletePoo(
  request: Request,
  env: Env,
  slug: string,
  pooId: string,
): Promise<Response> {
  const toilet = await loadToiletRow(env.DB, slug);
  if (!toilet) return errorJson(404, "NOT_FOUND", "Toilet not found");

  const owner = await isRequestOwner(request, env.DB, toilet);
  if (!owner) return errorJson(403, "FORBIDDEN", "Owner plunger key required");

  const res = await env.DB
    .prepare("DELETE FROM poos WHERE id = ? AND toilet_slug = ?")
    .bind(pooId, slug)
    .run();

  if ((res.meta?.changes ?? 0) === 0) {
    return errorJson(404, "NOT_FOUND", "Poo not found");
  }

  const pooCount = await countPoos(env.DB, slug);
  console.log(JSON.stringify({ event: "poo_flushed", slug, pooId, pooCount }));
  return json({ flushed: true, pooCount });
}
