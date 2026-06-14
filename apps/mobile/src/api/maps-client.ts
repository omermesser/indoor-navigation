import type {
  ApiErrorPayload,
  BuildingsResponse,
  FloorMap,
  FloorsResponse,
  SearchResponse,
} from "@indoor/map-types";
import { Platform } from "react-native";

const defaultBaseUrl =
  Platform.OS === "android"
    ? "http://192.168.1.3:3001"
    : "http://localhost:3001";

const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? defaultBaseUrl;

class ApiRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiRequestError";
  }
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`);

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;

    try {
      const payload = (await response.json()) as ApiErrorPayload;
      if (payload?.error?.message) {
        errorMessage = payload.error.message;
      }
    } catch {
      // Ignore parsing errors and keep generic status message.
    }

    throw new ApiRequestError(errorMessage);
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

export function getApiBaseUrl(): string {
  return baseUrl;
}
