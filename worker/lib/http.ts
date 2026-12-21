import { MAX_BODY_BYTES } from "@shared/catalog";
import type { ApiErrorBody } from "@shared/types";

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
