import {
  BACKDROPS,
  BOWL_STYLES,
  GARNISHES,
  INACTIVE_TTL_MS,
  LEGACY_MIN_PIN_LEN,
  MAX_CLOG_GOAL,
  MAX_MESSAGE_LEN,
  MAX_NAME_LEN,
  MAX_PIN_LEN,
  MAX_SENDER_NAME_LEN,
  MAX_UNLOCK_FUTURE_MS,
  MIN_CLOG_GOAL,
  MIN_PIN_LEN,
  POO_TYPES,
  POST_UNLOCK_GRACE_MS,
  TOPPERS,
  UNLOCK_MODES,
  type BackdropType,
  type BowlStyle,
  type GarnishType,
  type PooType,
  type TopperType,
  type UnlockMode,
} from "./catalog";
import type {
  AuthRequest,
  CreateToiletRequest,
  DropPooRequest,
  UnlockState,
  UpdateToiletRequest,
} from "./types";

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; code: string; error: string };

function isInList<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

function cleanSingleLine(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
}

function cleanMessage(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").trim();
}

export function validateCreateToilet(
  raw: unknown,
  nowMs: number = Date.now(),
): ValidationResult<CreateToiletRequest> {
  if (!raw || typeof raw !== "object") {
    return { ok: false, code: "INVALID_BODY", error: "Invalid request payload" };
  }
  const obj = raw as Record<string, unknown>;
  const ownerName = cleanSingleLine(obj.ownerName);
  if (ownerName.length < 1 || ownerName.length > MAX_NAME_LEN) {
    return {
      ok: false,
      code: "INVALID_OWNER_NAME",
      error: `Owner name must be 1-${MAX_NAME_LEN} characters`,
    };
  }

  if (!isInList<BowlStyle>(BOWL_STYLES, obj.bowlStyle)) {
    return { ok: false, code: "INVALID_BOWL", error: "Invalid bowl style" };
  }
  if (!isInList<TopperType>(TOPPERS, obj.topper)) {
    return { ok: false, code: "INVALID_TOPPER", error: "Invalid tank topper" };
  }
  if (!isInList<BackdropType>(BACKDROPS, obj.backdrop)) {
    return { ok: false, code: "INVALID_BACKDROP", error: "Invalid bathroom backdrop" };
  }
  if (!isInList<UnlockMode>(UNLOCK_MODES, obj.unlockMode)) {
    return { ok: false, code: "INVALID_UNLOCK_MODE", error: "Invalid unlock mode" };
  }

  let unlockAt: number | null = null;
  let unlockCount: number | null = null;

  if (obj.unlockMode === "date") {
    if (typeof obj.unlockAt !== "number" || !Number.isFinite(obj.unlockAt)) {
      return { ok: false, code: "INVALID_UNLOCK_DATE", error: "Unlock date is required" };
    }
    if (obj.unlockAt <= nowMs + 60_000) {
      return {
        ok: false,
        code: "UNLOCK_DATE_IN_PAST",
        error: "Unlock date must be at least 1 minute in the future",
      };
    }
    if (obj.unlockAt > nowMs + MAX_UNLOCK_FUTURE_MS) {
      return {
        ok: false,
        code: "UNLOCK_DATE_TOO_FAR",
        error: "Unlock date must be within 1 year",
      };
    }
    unlockAt = Math.floor(obj.unlockAt);
  } else if (obj.unlockMode === "clog") {
    if (
      typeof obj.unlockCount !== "number" ||
      !Number.isInteger(obj.unlockCount) ||
      obj.unlockCount < MIN_CLOG_GOAL ||
      obj.unlockCount > MAX_CLOG_GOAL
    ) {
      return {
        ok: false,
        code: "INVALID_CLOG_GOAL",
        error: `Clog goal must be an integer between ${MIN_CLOG_GOAL} and ${MAX_CLOG_GOAL}`,
      };
    }
    unlockCount = obj.unlockCount;
  }

  let pin: string | undefined;
  if (obj.pin !== undefined && obj.pin !== null && obj.pin !== "") {
    if (typeof obj.pin !== "string") {
      return { ok: false, code: "INVALID_PIN", error: "Invalid recovery PIN" };
    }
    const trimmedPin = obj.pin.trim();
    if (trimmedPin.length < MIN_PIN_LEN || trimmedPin.length > MAX_PIN_LEN) {
      return {
        ok: false,
        code: "INVALID_PIN",
        error: `Recovery PIN must be ${MIN_PIN_LEN}-${MAX_PIN_LEN} characters`,
      };
    }
    pin = trimmedPin;
  }

  return {
    ok: true,
    value: {
      ownerName,
      bowlStyle: obj.bowlStyle,
      topper: obj.topper,
      backdrop: obj.backdrop,
      unlockMode: obj.unlockMode,
      unlockAt,
      unlockCount,
      pin,
    },
  };
}

export function validateUpdateToilet(raw: unknown): ValidationResult<UpdateToiletRequest> {
  if (!raw || typeof raw !== "object") {
    return { ok: false, code: "INVALID_BODY", error: "Invalid request payload" };
  }
  const obj = raw as Record<string, unknown>;
  const out: UpdateToiletRequest = {};

  if (obj.isClosed !== undefined) {
    if (typeof obj.isClosed !== "boolean") {
      return { ok: false, code: "INVALID_CLOSED", error: "isClosed must be boolean" };
    }
    out.isClosed = obj.isClosed;
  }
  if (obj.forceUnlocked !== undefined) {
    if (typeof obj.forceUnlocked !== "boolean") {
      return { ok: false, code: "INVALID_UNLOCK", error: "forceUnlocked must be boolean" };
    }
    out.forceUnlocked = obj.forceUnlocked;
  }
  if (obj.bowlStyle !== undefined) {
    if (!isInList<BowlStyle>(BOWL_STYLES, obj.bowlStyle)) {
      return { ok: false, code: "INVALID_BOWL", error: "Invalid bowl style" };
    }
    out.bowlStyle = obj.bowlStyle;
  }
  if (obj.topper !== undefined) {
    if (!isInList<TopperType>(TOPPERS, obj.topper)) {
      return { ok: false, code: "INVALID_TOPPER", error: "Invalid topper" };
    }
    out.topper = obj.topper;
  }
  if (obj.backdrop !== undefined) {
    if (!isInList<BackdropType>(BACKDROPS, obj.backdrop)) {
      return { ok: false, code: "INVALID_BACKDROP", error: "Invalid backdrop" };
    }
    out.backdrop = obj.backdrop;
  }
  if (obj.pin !== undefined) {
    if (typeof obj.pin !== "string") {
      return { ok: false, code: "INVALID_PIN", error: "Invalid recovery PIN" };
    }
    const trimmed = obj.pin.trim();
    if (trimmed.length < MIN_PIN_LEN || trimmed.length > MAX_PIN_LEN) {
      return {
        ok: false,
        code: "INVALID_PIN",
        error: `Recovery PIN must be ${MIN_PIN_LEN}-${MAX_PIN_LEN} characters`,
      };
    }
    out.pin = trimmed;
  }

  if (Object.keys(out).length === 0) {
    return { ok: false, code: "EMPTY_UPDATE", error: "No valid fields to update" };
  }

  return { ok: true, value: out };
}

export function validateDropPoo(raw: unknown): ValidationResult<Required<Omit<DropPooRequest, "website">>> {
  if (!raw || typeof raw !== "object") {
    return { ok: false, code: "INVALID_BODY", error: "Invalid request payload" };
  }
  const obj = raw as Record<string, unknown>;

  if (typeof obj.website === "string" && obj.website.trim().length > 0) {
    return { ok: false, code: "SPAM_DETECTED", error: "Blocked automated submission" };
  }

  if (!isInList<PooType>(POO_TYPES, obj.pooType)) {
    return { ok: false, code: "INVALID_POO_TYPE", error: "Invalid poo type" };
  }

  const garnishRaw = obj.garnish ?? "none";
  if (!isInList<GarnishType>(GARNISHES, garnishRaw)) {
    return { ok: false, code: "INVALID_GARNISH", error: "Invalid garnish" };
  }

  const isAnonymous = obj.isAnonymous === true;
  const senderName = isAnonymous ? "" : cleanSingleLine(obj.senderName);
  if (!isAnonymous && (senderName.length < 1 || senderName.length > MAX_SENDER_NAME_LEN)) {
    return {
      ok: false,
      code: "INVALID_SENDER_NAME",
      error: `Nickname must be 1-${MAX_SENDER_NAME_LEN} characters (or toggle Anonymous)`,
    };
  }

  // All notes are strictly owner-only; ignore client attempts to make notes public
  const isSecret = true;
  const message = cleanMessage(obj.message);
  if (message.length < 1 || message.length > MAX_MESSAGE_LEN) {
    return {
      ok: false,
      code: "INVALID_MESSAGE",
      error: `Message must be 1-${MAX_MESSAGE_LEN} characters`,
    };
  }

  return {
    ok: true,
    value: {
      pooType: obj.pooType,
      garnish: garnishRaw,
      senderName,
      isAnonymous,
      isSecret,
      message,
    },
  };
}

export function validateAuthPayload(raw: unknown): ValidationResult<AuthRequest> {
  if (!raw || typeof raw !== "object") {
    return { ok: false, code: "INVALID_BODY", error: "Invalid auth payload" };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.useAccount === true) {
    return { ok: true, value: { useAccount: true } };
  }
  if (obj.useDevice === true) {
    return { ok: true, value: { useDevice: true } };
  }
  const ownerToken = typeof obj.ownerToken === "string" ? obj.ownerToken.trim() : "";
  const pin = typeof obj.pin === "string" ? obj.pin.trim() : "";

  if (ownerToken.length >= 16 && ownerToken.length <= 128) {
    return { ok: true, value: { ownerToken } };
  }
  if (pin.length >= LEGACY_MIN_PIN_LEN && pin.length <= MAX_PIN_LEN) {
    return { ok: true, value: { pin } };
  }
  return { ok: false, code: "INVALID_CREDENTIALS", error: "Provide a valid owner key or recovery PIN" };
}

export interface UnlockInput {
  unlockMode: UnlockMode;
  unlockAt: number | null;
  unlockCount: number | null;
  forceUnlocked: boolean;
}

export function computeUnlockState(
  toilet: UnlockInput,
  pooCount: number,
  nowMs: number = Date.now(),
): UnlockState {
  if (toilet.unlockMode === "instant") {
    return { isUnlocked: true, reason: "instant", remainingCount: null, unlocksAt: null };
  }
  if (toilet.forceUnlocked) {
    return {
      isUnlocked: true,
      reason: "force_unlocked",
      remainingCount: null,
      unlocksAt: toilet.unlockAt,
    };
  }
  if (toilet.unlockMode === "date") {
    const unlocksAt = toilet.unlockAt ?? 0;
    if (nowMs >= unlocksAt) {
      return { isUnlocked: true, reason: "date_reached", remainingCount: null, unlocksAt };
    }
    return { isUnlocked: false, reason: "date_locked", remainingCount: null, unlocksAt };
  }
  const goal = toilet.unlockCount ?? MIN_CLOG_GOAL;
  const remaining = Math.max(0, goal - pooCount);
  if (remaining === 0) {
    return { isUnlocked: true, reason: "clog_reached", remainingCount: 0, unlocksAt: null };
  }
  return { isUnlocked: false, reason: "clog_locked", remainingCount: remaining, unlocksAt: null };
}

export interface ExpiryInput {
  createdAt: number;
  lastActiveAt: number;
  unlockMode: UnlockMode;
  unlockAt: number | null;
}

export function computeExpiresAt(toilet: ExpiryInput): number {
  // Always guard against lastActiveAt === 0 during deploy/migration transitions
  const effectiveActive = Math.max(toilet.createdAt || 0, toilet.lastActiveAt || 0);
  const baseExpiry = effectiveActive + INACTIVE_TTL_MS;
  if (toilet.unlockMode === "date" && toilet.unlockAt !== null && Number.isFinite(toilet.unlockAt)) {
    return Math.max(baseExpiry, toilet.unlockAt + POST_UNLOCK_GRACE_MS);
  }
  return baseExpiry;
}
