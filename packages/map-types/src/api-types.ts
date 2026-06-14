import type { Building, Floor } from "./schemas.js";

export interface BuildingsResponse {
  buildings: Building[];
}

export interface FloorsResponse {
  floors: Floor[];
}

export interface ApiErrorPayload {
  error: {
    code: "BAD_REQUEST" | "NOT_FOUND" | "INTERNAL_ERROR";
    message: string;
  };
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
}

export interface SearchResponse {
  results: SearchResult[];
}
