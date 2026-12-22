import { MAX_BODY_BYTES } from "@shared/catalog";
import type { ApiErrorBody } from "@shared/types";
import { generateToken, hmacSha256Hex } from "./crypto";

let devFallbackIpSecret: string | null = null;
let warnedMissingSecret = false;

export const DOCUMENT_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://lh3.googleusercontent.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

export const API_CSP = "default-src 'none'; frame-ancestors 'none'";

export function applySecurityHeaders(
  headers: Headers,
  opts: { isHttps?: boolean; isApi?: boolean } = {},
): void {
  if (!headers.has("X-Content-Type-Options")) headers.set("X-Content-Type-Options", "nosniff");
  if (!headers.has("X-Frame-Options")) headers.set("X-Frame-Options", "DENY");
  if (!headers.has("Referrer-Policy")) headers.set("Referrer-Policy", "no-referrer");
  if (!headers.has("Permissions-Policy")) {
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  }
  if (!headers.has("Cross-Origin-Resource-Policy")) {
    headers.set("Cross-Origin-Resource-Policy", "same-origin");
  }
  if (!headers.has("Content-Security-Policy")) {
    headers.set("Content-Security-Policy", opts.isApi ? API_CSP : DOCUMENT_CSP);
  }
  if (opts.isHttps && !headers.has("Strict-Transport-Security")) {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
}

export function withSecurityHeaders(
  response: Response,
  opts: { isHttps?: boolean; isApi?: boolean },
): Response {
  const headers = new Headers(response.headers);
  applySecurityHeaders(headers, opts);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function json(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
  cookies?: string[],
): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  applySecurityHeaders(headers, { isApi: true });
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v);
    }
  }
  if (cookies) {
    for (const c of cookies) {
      headers.append("Set-Cookie", c);
    }
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export function errorJson(
  status: number,
  code: string,
  error: string,
  extra?: Partial<ApiErrorBody>,
  extraHeaders?: Record<string, string>,
): Response {
  const body: ApiErrorBody = { error, code, ...extra };
  return json(body, status, extraHeaders);
}

export async function readBoundedJson(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<{ ok: true; data: unknown } | { ok: false; response: Response }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      ok: false,
      response: errorJson(415, "UNSUPPORTED_MEDIA_TYPE", "Content-Type must be application/json"),
    };
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return {
      ok: false,
      response: errorJson(413, "PAYLOAD_TOO_LARGE", "Request body exceeds maximum size"),
    };
  }

  if (!request.body) {
    return { ok: false, response: errorJson(400, "EMPTY_BODY", "Request body is required") };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return {
          ok: false,
          response: errorJson(413, "PAYLOAD_TOO_LARGE", "Request body exceeds maximum size"),
        };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(merged);
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: errorJson(400, "INVALID_JSON", "Malformed JSON body") };
  }
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return "127.0.0.1";
}

/** Returns the Worker HMAC signing secret (IP_HASH_SECRET in prod; ephemeral per-isolate key in dev/tests) */
export function getSigningSecret(env: Env): string {
  const secret = env.IP_HASH_SECRET?.trim();
  if (secret) return secret;
  if (!devFallbackIpSecret) {
    devFallbackIpSecret = generateToken(32);
  }
  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(JSON.stringify({ event: "ip_hash_secret_missing_using_ephemeral" }));
  }
  return devFallbackIpSecret;
}

/**
 * Computes a keyed HMAC-SHA256 hash of the client IP using Cloudflare Worker secret IP_HASH_SECRET
 * so stored hashes cannot be reversed via offline IPv4 dictionary attacks.
 */
export async function hashClientIp(
  request: Request,
  env: Env,
  hexLen = 32,
): Promise<string> {
  const digest = await hmacSha256Hex(getSigningSecret(env), getClientIp(request));
  return digest.slice(0, hexLen);
}

/**
 * Defense-in-depth CSRF check for mutating /api/* requests:
 * rejects mismatched Origin or cross-site/same-site Sec-Fetch-Site headers.
 */
export function verifySameOriginMutation(request: Request): Response | null {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return null;
  }

  const expectedOrigin = new URL(request.url).origin;
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== expectedOrigin) {
    return errorJson(403, "CSRF_REJECTED", "Cross-origin state-changing request blocked");
  }

  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return errorJson(403, "CSRF_REJECTED", "Cross-site state-changing request blocked");
  }

  return null;
}
