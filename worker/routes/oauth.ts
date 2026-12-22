import { MAX_NAME_LEN, OWNER_SESSION_TTL_MS } from "@shared/catalog";
import type { MeResponse } from "@shared/types";
import {
  buildClearOauthStateCookie,
  buildClearUserSessionCookie,
  buildOauthStateCookie,
  buildUserSessionCookie,
  OAUTH_STATE_COOKIE_NAME,
  readCookieValue,
  readDeviceTokenFromRequest,
  readSessionTokenFromRequest,
  readUserSession,
} from "../lib/auth";
import {
  constantTimeEqualHex,
  generateToken,
  hmacSha256Hex,
  sha256Base64Url,
  sha256Hex,
} from "../lib/crypto";
import { getSigningSecret, json } from "../lib/http";
import { checkRateLimit } from "../lib/rateLimit";
import { countPoos, mapToiletPublic, type ToiletRow } from "./toilets";

const SAFE_RETURN_RE = /^\/[a-zA-Z0-9/_-]*$/;

export function isGoogleOAuthConfigured(env: Env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim());
}

export function sanitizeReturnTo(raw: string | null): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (trimmed.startsWith("//") || !SAFE_RETURN_RE.test(trimmed)) return "/";
  return trimmed;
}

function encodeBase64UrlUtf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64UrlUtf8(b64: string): string | null {
  try {
    const padded = b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function redirectWithCookies(location: string, cookies: string[] = []): Response {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store",
  });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(null, { status: 302, headers });
}

interface OAuthStatePayload {
  s: string; // state nonce
  v: string; // PKCE code_verifier
  r: string; // sanitized returnTo path
  e: number; // expiry epoch ms
}

export async function handleGoogleOAuthStart(request: Request, env: Env): Promise<Response> {
  const limit = await checkRateLimit(env.DB, request, env, "oauth_start", 30, 15 * 60 * 1000);
  if (!limit.allowed) {
    return redirectWithCookies("/?authError=rate_limited");
  }

  const url = new URL(request.url);
  const returnTo = sanitizeReturnTo(url.searchParams.get("returnTo"));
  if (!isGoogleOAuthConfigured(env)) {
    return redirectWithCookies("/?authError=oauth_not_configured");
  }

  const state = generateToken(24);
  const verifier = generateToken(32);
  const challenge = await sha256Base64Url(verifier);
  const payload: OAuthStatePayload = {
    s: state,
    v: verifier,
    r: returnTo,
    e: Date.now() + 10 * 60 * 1000,
  };
  const encoded = encodeBase64UrlUtf8(JSON.stringify(payload));
  const sig = await hmacSha256Hex(getSigningSecret(env), encoded);
  const signedCookieValue = `${encoded}.${sig}`;

  const redirectUri = `${url.origin}/api/auth/google/callback`;
  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", env.GOOGLE_CLIENT_ID!.trim());
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
  googleAuthUrl.searchParams.set("response_type", "code");
  // Request only openid + profile (no email PII stored, zero Google sensitive-scope review)
  googleAuthUrl.searchParams.set("scope", "openid profile");
  googleAuthUrl.searchParams.set("state", state);
  googleAuthUrl.searchParams.set("code_challenge", challenge);
  googleAuthUrl.searchParams.set("code_challenge_method", "S256");
  googleAuthUrl.searchParams.set("prompt", "select_account");

  return redirectWithCookies(googleAuthUrl.toString(), [
    buildOauthStateCookie(request, signedCookieValue),
  ]);
}

export async function handleGoogleOAuthCallback(request: Request, env: Env): Promise<Response> {
  const clearState = buildClearOauthStateCookie(request);
  if (!isGoogleOAuthConfigured(env)) {
    return redirectWithCookies("/?authError=oauth_not_configured", [clearState]);
  }

  const url = new URL(request.url);
  const oauthErr = url.searchParams.get("error");
  if (oauthErr) {
    return redirectWithCookies("/?authError=cancelled", [clearState]);
  }

  const code = url.searchParams.get("code")?.trim() ?? "";
  const stateParam = url.searchParams.get("state")?.trim() ?? "";
  const rawCookie = readCookieValue(request, OAUTH_STATE_COOKIE_NAME);
  if (!code || !stateParam || !rawCookie) {
    return redirectWithCookies("/?authError=invalid_state", [clearState]);
  }

  const dot = rawCookie.indexOf(".");
  if (dot <= 0) {
    return redirectWithCookies("/?authError=invalid_state", [clearState]);
  }
  const encoded = rawCookie.slice(0, dot);
  const providedSig = rawCookie.slice(dot + 1);
  const expectedSig = await hmacSha256Hex(getSigningSecret(env), encoded);
  if (!constantTimeEqualHex(providedSig, expectedSig)) {
    return redirectWithCookies("/?authError=invalid_state", [clearState]);
  }

  const decodedJson = decodeBase64UrlUtf8(encoded);
  if (!decodedJson) {
    return redirectWithCookies("/?authError=invalid_state", [clearState]);
  }

  let parsed: OAuthStatePayload;
  try {
    parsed = JSON.parse(decodedJson) as OAuthStatePayload;
  } catch {
    return redirectWithCookies("/?authError=invalid_state", [clearState]);
  }

  const stateHashProvided = await sha256Hex(stateParam);
  const stateHashExpected = await sha256Hex(parsed.s ?? "");
  if (
    !parsed.s ||
    !parsed.v ||
    Date.now() > parsed.e ||
    !constantTimeEqualHex(stateHashProvided, stateHashExpected)
  ) {
    return redirectWithCookies("/?authError=expired_state", [clearState]);
  }

  // Exchange authorization code + PKCE verifier server-to-server
  const redirectUri = `${url.origin}/api/auth/google/callback`;
  const tokenForm = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID!.trim(),
    client_secret: env.GOOGLE_CLIENT_SECRET!.trim(),
    code,
    code_verifier: parsed.v,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
  });

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: tokenForm.toString(),
  });
  if (!tokenRes.ok) {
    console.error(JSON.stringify({ event: "google_token_exchange_failed", status: tokenRes.status }));
    return redirectWithCookies("/?authError=token_failed", [clearState]);
  }

  const tokenBody = (await tokenRes.json()) as { access_token?: string };
  if (!tokenBody.access_token) {
    return redirectWithCookies("/?authError=token_failed", [clearState]);
  }

  const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokenBody.access_token}` },
  });
  if (!profileRes.ok) {
    console.error(JSON.stringify({ event: "google_userinfo_failed", status: profileRes.status }));
    return redirectWithCookies("/?authError=profile_failed", [clearState]);
  }

  const profile = (await profileRes.json()) as {
    sub?: string;
    name?: string;
    given_name?: string;
    picture?: string;
  };
  const sub = profile.sub?.trim();
  if (!sub || sub.length > 128) {
    return redirectWithCookies("/?authError=profile_failed", [clearState]);
  }

  const rawName = (profile.given_name || profile.name || "Friend")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  const displayName = rawName.slice(0, MAX_NAME_LEN) || "Friend";
  const avatarUrl =
    typeof profile.picture === "string" && profile.picture.startsWith("https://")
      ? profile.picture.slice(0, 512)
      : null;

  const nowMs = Date.now();
  const newUserId = `u_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

  const userRow = await env.DB
    .prepare(
      `INSERT INTO users (id, provider, provider_sub, display_name, avatar_url, created_at, last_login_at)
       VALUES (?, 'google', ?, ?, ?, ?, ?)
       ON CONFLICT(provider, provider_sub) DO UPDATE SET
         display_name = excluded.display_name,
         avatar_url = excluded.avatar_url,
         last_login_at = excluded.last_login_at
       RETURNING id`,
    )
    .bind(newUserId, sub, displayName, avatarUrl, nowMs, nowMs)
    .first<{ id: string }>();

  const userId = userRow?.id ?? newUserId;
  const sessionToken = generateToken(32);
  const sessionHash = await sha256Hex(sessionToken);

  await env.DB
    .prepare(
      "INSERT INTO user_sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    )
    .bind(sessionHash, userId, nowMs, nowMs + OWNER_SESSION_TTL_MS)
    .run();

  const safeReturnTo = sanitizeReturnTo(parsed.r);
  let targetPath = safeReturnTo;
  if (safeReturnTo === "/") {
    const owned = await env.DB
      .prepare("SELECT slug FROM toilets WHERE owner_user_id = ? LIMIT 1")
      .bind(userId)
      .first<{ slug: string }>();
    if (owned?.slug) {
      targetPath = `/t/${owned.slug}`;
    }
  }

  console.log(JSON.stringify({ event: "google_oauth_login", userId }));
  return redirectWithCookies(targetPath, [
    clearState,
    buildUserSessionCookie(request, sessionToken),
  ]);
}

export async function handleAccountLogout(request: Request, env: Env): Promise<Response> {
  const token = readSessionTokenFromRequest(request);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await env.DB
      .prepare("DELETE FROM user_sessions WHERE token_hash = ?")
      .bind(tokenHash)
      .run();
  }
  return json({ signedOut: true }, 200, undefined, [buildClearUserSessionCookie(request)]);
}

export async function handleGetMe(request: Request, env: Env): Promise<Response> {
  const oauthEnabled = isGoogleOAuthConfigured(env);
  const user = await readUserSession(request, env.DB);

  if (user) {
    const row = await env.DB
      .prepare("SELECT * FROM toilets WHERE owner_user_id = ? LIMIT 1")
      .bind(user.id)
      .first<ToiletRow>();
    if (!row) {
      return json({ user, toilet: null, oauthEnabled } satisfies MeResponse);
    }
    const pooCount = await countPoos(env.DB, row.slug);
    return json({
      user,
      toilet: mapToiletPublic(row, pooCount, true),
      oauthEnabled,
    } satisfies MeResponse);
  }

  // Legacy device lookup for existing pre-OAuth toilets
  const deviceToken = readDeviceTokenFromRequest(request);
  if (deviceToken) {
    const deviceHash = await sha256Hex(deviceToken);
    const row = await env.DB
      .prepare(
        "SELECT * FROM toilets WHERE device_token_hash = ? AND owner_user_id IS NULL ORDER BY created_at DESC LIMIT 1",
      )
      .bind(deviceHash)
      .first<ToiletRow>();
    if (row) {
      const pooCount = await countPoos(env.DB, row.slug);
      return json({
        user: null,
        toilet: mapToiletPublic(row, pooCount, true),
        oauthEnabled,
      } satisfies MeResponse);
    }
  }

  return json({ user: null, toilet: null, oauthEnabled } satisfies MeResponse);
}
