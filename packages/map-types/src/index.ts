export * from "./schemas.js";
export * from "./api-types.js";
export * from "./qr.js";

export interface SearchResult {
  id: string;
  kind: "room" | "poi";
  buildingId: string;
  floorId: string;
  name: string;
  description?: string;
  tags?: string[];
  nodeId?: string;
}
