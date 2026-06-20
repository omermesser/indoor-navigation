import type {
  ApiErrorPayload,
  AuthResponse,
  Building,
  BuildingsResponse,
  FloorMap,
  FloorsResponse,
  LoginRequest,
  MeResponse,
  RegisterRequest,
  SearchResponse,
} from "@indoor/map-types";

const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:3001";

// Max time to wait for the backend before giving up. Without this, an
// unreachable backend (network up, server down) hangs on the OS default
// timeout, so the app gets stuck "loading" instead of falling back to the
// cached/offline map. Override with EXPO_PUBLIC_API_TIMEOUT_MS.
const REQUEST_TIMEOUT_MS = Number(
  process.env.EXPO_PUBLIC_API_TIMEOUT_MS ?? 30000,
);

class ApiRequestError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
  }
}

// In-memory bearer token, kept in sync with secure storage by AuthProvider.
let authToken: string | null = null;

/** Set (or clear with null) the bearer token attached to every API request. */
export function setAuthToken(token: string | null): void {
  authToken = token;
}

function authHeaders(): Record<string, string> {
  return authToken ? { Authorization: `Bearer ${authToken}` } : {};
}

// fetch with an abort-based timeout (RN has no built-in request timeout).
async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function request<T>(path: string): Promise<T> {
  const response = await fetchWithTimeout(`${baseUrl}${path}`, {
    headers: authHeaders(),
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    let errorCode: string | undefined;

    try {
      const payload = (await response.json()) as ApiErrorPayload;
      if (payload?.error?.message) errorMessage = payload.error.message;
      if (payload?.error?.code) errorCode = payload.error.code;
    } catch {
      // Ignore parsing errors and keep generic status message.
    }

    throw new ApiRequestError(errorMessage, errorCode);
  }

  return (await response.json()) as T;
}

async function put<T>(path: string, body: unknown): Promise<T> {
<<<<<<< HEAD
  const response = await fetch(`${baseUrl}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    let errorCode: string | undefined;

    try {
      const payload = (await response.json()) as ApiErrorPayload;
      if (payload?.error?.message) errorMessage = payload.error.message;
      if (payload?.error?.code) errorCode = payload.error.code;
    } catch {
      // ignore
    }

    throw new ApiRequestError(errorMessage, errorCode);
  }

  return (await response.json()) as T;
}

async function post<T>(path: string, body: unknown): Promise<T> {
=======
>>>>>>> 7f1b88024d23c0c1d832ecc7cfc3af957bc5c02c
  const response = await fetch(`${baseUrl}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    let errorCode: string | undefined;

    try {
      const payload = (await response.json()) as ApiErrorPayload;
      if (payload?.error?.message) errorMessage = payload.error.message;
      if (payload?.error?.code) errorCode = payload.error.code;
    } catch {
      // ignore
    }

    throw new ApiRequestError(errorMessage, errorCode);
  }

  return (await response.json()) as T;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetchWithTimeout(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    let errorCode: string | undefined;

    try {
      const payload = (await response.json()) as ApiErrorPayload;
      if (payload?.error?.message) errorMessage = payload.error.message;
      if (payload?.error?.code) errorCode = payload.error.code;
    } catch {
      // ignore
    }

    throw new ApiRequestError(errorMessage, errorCode);
  }

  return (await response.json()) as T;
}

export async function fetchBuildings(): Promise<BuildingsResponse> {
  return request<BuildingsResponse>("/api/buildings");
}

export async function fetchFloors(buildingId: string): Promise<FloorsResponse> {
  return request<FloorsResponse>(
    `/api/buildings/${encodeURIComponent(buildingId)}/floors`,
  );
}

/** Load a single building by id (e.g. when opening from a QR or recents). */
export async function fetchBuilding(buildingId: string): Promise<Building> {
  return request<Building>(`/api/buildings/${encodeURIComponent(buildingId)}`);
}

/** Resolve a building from its human-entered code ("enter code" flow). */
export async function fetchBuildingByCode(code: string): Promise<Building> {
  return request<Building>(
    `/api/buildings/by-code/${encodeURIComponent(code)}`,
  );
}

export async function fetchFloorMap(floorId: string): Promise<FloorMap> {
  return request<FloorMap>(`/api/floors/${encodeURIComponent(floorId)}/map`);
}

// buildingId scopes results to a single map (the one the user has open).
function buildingScopeParam(buildingId?: string): string {
  return buildingId ? `&buildingId=${encodeURIComponent(buildingId)}` : "";
}

export async function fetchSearch(
  query: string,
  buildingId?: string,
): Promise<SearchResponse> {
  return request<SearchResponse>(
    `/api/search?q=${encodeURIComponent(query)}${buildingScopeParam(buildingId)}`,
  );
}

export async function fetchByTag(
  tag: string,
  buildingId?: string,
): Promise<SearchResponse> {
  return request<SearchResponse>(
    `/api/search?tag=${encodeURIComponent(tag)}${buildingScopeParam(buildingId)}`,
  );
}

export async function registerUser(req: RegisterRequest): Promise<AuthResponse> {
  return post<AuthResponse>("/api/auth/register", req);
}

export async function loginUser(req: LoginRequest): Promise<AuthResponse> {
  return post<AuthResponse>("/api/auth/login", req);
}

<<<<<<< HEAD
export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  await put<{ success: boolean }>("/api/auth/password", { userId, currentPassword, newPassword });
=======
export async function fetchMe(): Promise<MeResponse> {
  return request<MeResponse>("/api/auth/me");
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await put<{ success: boolean }>("/api/auth/password", {
    userId,
    currentPassword,
    newPassword,
  });
>>>>>>> 7f1b88024d23c0c1d832ecc7cfc3af957bc5c02c
}

export function getApiBaseUrl(): string {
  return baseUrl;
}
