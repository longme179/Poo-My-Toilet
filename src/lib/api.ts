import type {
  ApiErrorBody,
  AuthRequest,
  CreateToiletRequest,
  CreateToiletResponse,
  DropPooRequest,
  DropPooResponse,
  MeResponse,
  MyToiletResponse,
  PooListResponse,
  ToiletPublic,
  ToiletViewResponse,
  UpdateToiletRequest,
} from "@shared/types";

export class ApiError extends Error {
  status: number;
  code: string;
  retryAfterSec?: number;
  existingSlug?: string;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error);
    this.status = status;
    this.code = body.code;
    this.retryAfterSec = body.retryAfterSec;
    this.existingSlug = body.existingSlug;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(url, {
    credentials: "same-origin",
    ...init,
    headers,
  });

  const data = (await res.json().catch(() => ({
    error: "Unexpected server response",
    code: "BAD_RESPONSE",
  }))) as T | ApiErrorBody;

  if (!res.ok) {
    throw new ApiError(res.status, data as ApiErrorBody);
  }
  return data as T;
}

export const api = {
  getMe: () => requestJson<MeResponse>("/api/me"),

  logoutAccount: () =>
    requestJson<{ signedOut: boolean }>("/api/auth/logout", {
      method: "POST",
    }),

  getMyToilet: () => requestJson<MyToiletResponse>("/api/me/toilet"),

  createToilet: (payload: CreateToiletRequest) =>
    requestJson<CreateToiletResponse>("/api/toilets", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getToilet: (slug: string) => requestJson<ToiletPublic>(`/api/toilets/${encodeURIComponent(slug)}`),

  getToiletView: (slug: string, page = 1) =>
    requestJson<ToiletViewResponse>(
      `/api/toilets/${encodeURIComponent(slug)}/view?page=${page}`,
    ),

  updateToilet: (slug: string, payload: UpdateToiletRequest) =>
    requestJson<ToiletPublic>(`/api/toilets/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteToilet: (slug: string) =>
    requestJson<{ deleted: boolean }>(`/api/toilets/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    }),

  authOwner: (slug: string, payload: AuthRequest) =>
    requestJson<{ authenticated: boolean; toilet: ToiletPublic }>(
      `/api/toilets/${encodeURIComponent(slug)}/auth`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    ),

  logoutOwner: (slug: string) =>
    requestJson<{ authenticated: boolean }>(`/api/toilets/${encodeURIComponent(slug)}/auth`, {
      method: "DELETE",
    }),

  listPoos: (slug: string, page = 1) =>
    requestJson<PooListResponse>(`/api/toilets/${encodeURIComponent(slug)}/poos?page=${page}`),

  dropPoo: (slug: string, payload: DropPooRequest) =>
    requestJson<DropPooResponse>(`/api/toilets/${encodeURIComponent(slug)}/poos`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  flushPoo: (slug: string, id: string) =>
    requestJson<{ flushed: boolean; pooCount: number }>(
      `/api/toilets/${encodeURIComponent(slug)}/poos/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    ),
};
