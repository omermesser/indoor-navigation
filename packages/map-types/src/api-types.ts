import type { Building, Floor } from "./schemas.js";

export interface BuildingsResponse {
  buildings: Building[];
}

export interface FloorsResponse {
  floors: Floor[];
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
  buildingName: string;
  floorName: string;
  floorId: string;
  nodeId?: string;
  tags?: string[];
}

export interface SearchResponse {
  results: SearchResult[];
}
