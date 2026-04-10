import type {
  ApiErrorPayload,
  BuildingsResponse,
  FloorAnchorsResponse,
  FloorMap,
  FloorMapBaseResponse,
  FloorPoisResponse,
  FloorsResponse,
} from "@indoor/map-types";
import { Platform } from "react-native";

const defaultBaseUrl =
  Platform.OS === "android" ? "http://10.0.2.2:3001" : "http://localhost:3001";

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

export async function fetchFloorMapBase(
  floorId: string,
): Promise<FloorMapBaseResponse> {
  return request<FloorMapBaseResponse>(
    `/api/floors/${encodeURIComponent(floorId)}/map-base`,
  );
}

export async function fetchFloorPois(
  floorId: string,
): Promise<FloorPoisResponse> {
  return request<FloorPoisResponse>(
    `/api/floors/${encodeURIComponent(floorId)}/pois`,
  );
}

export async function fetchFloorAnchors(
  floorId: string,
): Promise<FloorAnchorsResponse> {
  return request<FloorAnchorsResponse>(
    `/api/floors/${encodeURIComponent(floorId)}/anchors`,
  );
}

export async function fetchFloorMap(floorId: string): Promise<FloorMap> {
  return request<FloorMap>(`/api/floors/${encodeURIComponent(floorId)}/map`);
}

export function getApiBaseUrl(): string {
  return baseUrl;
}
