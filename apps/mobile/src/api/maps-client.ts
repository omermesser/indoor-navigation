import type {
  ApiErrorPayload,
  AuthResponse,
  BuildingsResponse,
  FloorMap,
  FloorsResponse,
  LoginRequest,
  RegisterRequest,
  SearchResponse,
} from "@indoor/map-types";

const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:3001";

class ApiRequestError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
  }
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`);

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
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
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

export async function fetchBuildings(): Promise<BuildingsResponse> {
  return request<BuildingsResponse>("/api/buildings");
}

export async function fetchFloors(buildingId: string): Promise<FloorsResponse> {
  return request<FloorsResponse>(
    `/api/buildings/${encodeURIComponent(buildingId)}/floors`,
  );
}

export async function fetchFloorMap(floorId: string): Promise<FloorMap> {
  return request<FloorMap>(`/api/floors/${encodeURIComponent(floorId)}/map`);
}

export async function fetchSearch(query: string): Promise<SearchResponse> {
  return request<SearchResponse>(`/api/search?q=${encodeURIComponent(query)}`);
}

export async function fetchByTag(tag: string): Promise<SearchResponse> {
  return request<SearchResponse>(`/api/search?tag=${encodeURIComponent(tag)}`);
}

export async function registerUser(req: RegisterRequest): Promise<AuthResponse> {
  return post<AuthResponse>("/api/auth/register", req);
}

export async function loginUser(req: LoginRequest): Promise<AuthResponse> {
  return post<AuthResponse>("/api/auth/login", req);
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  await put<{ success: boolean }>("/api/auth/password", { userId, currentPassword, newPassword });
}

export function getApiBaseUrl(): string {
  return baseUrl;
}
