import type { Building, Floor } from "./schemas.js";

export interface BuildingsResponse {
  buildings: Building[];
}

export interface FloorsResponse {
  floors: Floor[];
}

// A minimal, denormalized floor-plan "fingerprint" for a building's
// representative floor: room outlines, wall polylines, the node graph, and edges
// as index pairs into `nodes`. All coordinates are floor pixels (rounded ints).
// Powers the dashboard card previews without fetching full floor maps.
// Each node is `[x, y, kind]` where kind is 0 = point, 1 = poi, 2 = portal.
export interface BuildingPreview {
  buildingId: string;
  nodes: [number, number, number][];
  edges: [number, number][];
  walls: [number, number][][];
  rooms: [number, number][][];
}

export interface BuildingPreviewsResponse {
  previews: BuildingPreview[];
}

export interface ApiErrorPayload {
  error: {
    code:
      | "BAD_REQUEST"
      | "NOT_FOUND"
      | "INTERNAL_ERROR"
      | "UNAUTHORIZED"
      | "FORBIDDEN"
      | "EMAIL_ALREADY_EXISTS"
      | "CODE_ALREADY_EXISTS"
      | "NAME_ALREADY_EXISTS"
      | "INVALID_CREDENTIALS";
    message: string;
  };
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface MeResponse {
  user: AuthUser;
}

export type SearchResultKind = "room" | "poi";

export interface SearchResult {
  id: string;
  kind: SearchResultKind;
  name: string;
  buildingId: string;
  buildingName: string;
  floorName: string;
  floorId: string;
  nodeId?: string;
  tags?: string[];
}

export interface SearchResponse {
  results: SearchResult[];
}
