import { OWNER_SESSION_TTL_MS } from "@shared/catalog";
import { constantTimeEqualHex, sha256Hex } from "./crypto";

export interface ToiletAuthRow {
  slug: string;
  owner_token_hash: string;
  device_token_hash?: string | null;
}

const SLUG_SAFE_RE = /^[a-z0-9]{4,24}$/;
export const DEVICE_COOKIE_NAME = "pmt_device";

export function isValidSlug(slug: string): boolean {
  return SLUG_SAFE_RE.test(slug);
}

export function cookieNameForSlug(slug: string): string {
  return `pmt_own_${slug}`;
}

export function previewCookieNameForSlug(slug: string): string {
  return `pmt_prev_${slug}`;
}

function readCookieValue(request: Request, targetName: string): string | null {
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

export function isPreviewModeActive(request: Request, slug: string): boolean {
  return readCookieValue(request, previewCookieNameForSlug(slug)) === "1";
}

export async function isRequestOwner(
  request: Request,
  db: D1Database,
  toilet: ToiletAuthRow,
): Promise<boolean> {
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

  // Passwordless Device Auto-Login (safe on shared Wi-Fi because device token is random per browser, never IP-based)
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
