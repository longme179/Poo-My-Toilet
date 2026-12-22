import { OWNER_SESSION_TTL_MS } from "@shared/catalog";
import type { AuthUser } from "@shared/types";
import { constantTimeEqualHex, sha256Hex } from "./crypto";

export interface ToiletAuthRow {
  slug: string;
  owner_token_hash: string;
  device_token_hash?: string | null;
  owner_user_id?: string | null;
}

const SLUG_SAFE_RE = /^[a-z0-9]{4,24}$/;
export const DEVICE_COOKIE_NAME = "pmt_device";
export const SESSION_COOKIE_NAME = "pmt_session";
export const OAUTH_STATE_COOKIE_NAME = "pmt_oauth_state";

export function isValidSlug(slug: string): boolean {
  return SLUG_SAFE_RE.test(slug);
}

export function cookieNameForSlug(slug: string): string {
  return `pmt_own_${slug}`;
}

export function previewCookieNameForSlug(slug: string): string {
  return `pmt_prev_${slug}`;
}

export function readCookieValue(request: Request, targetName: string): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (key !== targetName) continue;
    try {
      return decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

export function readOwnerTokenFromRequest(request: Request, slug: string): string | null {
  const headerToken = request.headers.get("x-owner-token")?.trim();
  if (headerToken && headerToken.length >= 16 && headerToken.length <= 128) {
    return headerToken;
  }

  const rawVal = readCookieValue(request, cookieNameForSlug(slug));
  if (rawVal && rawVal.length >= 16 && rawVal.length <= 128) {
    return rawVal;
  }
  return null;
}

export function readDeviceTokenFromRequest(request: Request): string | null {
  const rawVal = readCookieValue(request, DEVICE_COOKIE_NAME);
  if (rawVal && rawVal.length >= 16 && rawVal.length <= 128) {
    return rawVal;
  }
  return null;
}

export function readSessionTokenFromRequest(request: Request): string | null {
  const rawVal = readCookieValue(request, SESSION_COOKIE_NAME);
  if (rawVal && rawVal.length >= 16 && rawVal.length <= 128) {
    return rawVal;
  }
  return null;
}

export function isPreviewModeActive(request: Request, slug: string): boolean {
  return readCookieValue(request, previewCookieNameForSlug(slug)) === "1";
}

export async function readUserSession(
  request: Request,
  db: D1Database,
  nowMs = Date.now(),
): Promise<AuthUser | null> {
  const token = readSessionTokenFromRequest(request);
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT u.id, u.provider, u.display_name, u.avatar_url
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(tokenHash, nowMs)
    .first<{
      id: string;
      provider: string;
      display_name: string;
      avatar_url: string | null;
    }>();

  if (!row) return null;
  return {
    id: row.id,
    provider: "google",
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
  };
}

export async function isRequestOwner(
  request: Request,
  db: D1Database,
  toilet: ToiletAuthRow,
): Promise<boolean> {
  // 1. Account-owned toilet (Google OAuth): verify pmt_session unless Preview-as-Friend is active
  if (toilet.owner_user_id) {
    if (isPreviewModeActive(request, toilet.slug)) return false;
    const user = await readUserSession(request, db);
    return user !== null && user.id === toilet.owner_user_id;
  }

  // 2. Legacy toilets (owner_user_id IS NULL): keep existing token/session/device ownership working
  const token = readOwnerTokenFromRequest(request, toilet.slug);
  if (token) {
    const tokenHash = await sha256Hex(token);
    if (constantTimeEqualHex(tokenHash, toilet.owner_token_hash)) {
      return true;
    }
    const minCreatedAt = Date.now() - OWNER_SESSION_TTL_MS;
    const session = await db
      .prepare(
        "SELECT 1 AS ok FROM owner_sessions WHERE token_hash = ? AND toilet_slug = ? AND created_at >= ?",
      )
      .bind(tokenHash, toilet.slug, minCreatedAt)
      .first<{ ok: number }>();
    if (session?.ok === 1) return true;
  }

  if (toilet.device_token_hash && !isPreviewModeActive(request, toilet.slug)) {
    const deviceToken = readDeviceTokenFromRequest(request);
    if (deviceToken) {
      const deviceHash = await sha256Hex(deviceToken);
      if (constantTimeEqualHex(deviceHash, toilet.device_token_hash)) {
        return true;
      }
    }
  }

  return false;
}

export function buildOwnerCookie(request: Request, slug: string, token: string): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const attrs = [
    `${cookieNameForSlug(slug)}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    `Path=/api/toilets/${slug}`,
    "Max-Age=31536000",
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

export function buildClearOwnerCookie(request: Request, slug: string): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const attrs = [
    `${cookieNameForSlug(slug)}=`,
    "HttpOnly",
    "SameSite=Lax",
    `Path=/api/toilets/${slug}`,
    "Max-Age=0",
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

export function buildDeviceCookie(request: Request, token: string): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const attrs = [
    `${DEVICE_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/api",
    "Max-Age=31536000",
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

export function buildUserSessionCookie(request: Request, token: string): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const maxAgeSec = Math.floor(OWNER_SESSION_TTL_MS / 1000);
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/api",
    `Max-Age=${maxAgeSec}`,
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

export function buildClearUserSessionCookie(request: Request): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/api",
    "Max-Age=0",
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

export function buildOauthStateCookie(request: Request, value: string): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const attrs = [
    `${OAUTH_STATE_COOKIE_NAME}=${encodeURIComponent(value)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/api/auth",
    "Max-Age=600",
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

export function buildClearOauthStateCookie(request: Request): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const attrs = [
    `${OAUTH_STATE_COOKIE_NAME}=`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/api/auth",
    "Max-Age=0",
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

export function buildPreviewCookie(request: Request, slug: string, active: boolean): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const attrs = [
    `${previewCookieNameForSlug(slug)}=${active ? "1" : ""}`,
    "HttpOnly",
    "SameSite=Lax",
    `Path=/api/toilets/${slug}`,
    active ? "Max-Age=86400" : "Max-Age=0",
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}
