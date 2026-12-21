import { constantTimeEqualHex, sha256Hex } from "./crypto";

export interface ToiletAuthRow {
  slug: string;
  owner_token_hash: string;
}

const SLUG_SAFE_RE = /^[a-z0-9]{4,24}$/;

export function isValidSlug(slug: string): boolean {
  return SLUG_SAFE_RE.test(slug);
}

export function cookieNameForSlug(slug: string): string {
  return `pmt_own_${slug}`;
}

export function readOwnerTokenFromRequest(request: Request, slug: string): string | null {
  const headerToken = request.headers.get("x-owner-token")?.trim();
  if (headerToken && headerToken.length >= 16 && headerToken.length <= 128) {
    return headerToken;
  }

  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  const targetName = cookieNameForSlug(slug);
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (key !== targetName) continue;
    const rawVal = part.slice(eq + 1).trim();
    if (rawVal.length >= 16 && rawVal.length <= 128) {
      return decodeURIComponent(rawVal);
    }
  }
  return null;
}

export async function isRequestOwner(
  request: Request,
  db: D1Database,
  toilet: ToiletAuthRow,
): Promise<boolean> {
  const token = readOwnerTokenFromRequest(request, toilet.slug);
  if (!token) return false;
  const tokenHash = await sha256Hex(token);
  if (constantTimeEqualHex(tokenHash, toilet.owner_token_hash)) {
    return true;
  }
  const session = await db
    .prepare("SELECT 1 AS ok FROM owner_sessions WHERE token_hash = ? AND toilet_slug = ?")
    .bind(tokenHash, toilet.slug)
    .first<{ ok: number }>();
  return session?.ok === 1;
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
