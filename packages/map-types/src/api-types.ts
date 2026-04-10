import type {
  Building,
  EntityId,
  Floor,
  GraphEdge,
  GraphNode,
  PointOfInterest,
  QrAnchor,
} from "./index.js";

export interface BuildingsResponse {
  buildings: Building[];
}

export interface FloorsResponse {
  floors: Floor[];
}

export interface FloorGraphResponse {
  floorId: EntityId;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface FloorPoisResponse {
  floorId: EntityId;
  pois: PointOfInterest[];
}

export interface FloorAnchorsResponse {
  floorId: EntityId;
  anchors: QrAnchor[];
}

export interface ApiErrorPayload {
  error: {
    code: "BAD_REQUEST" | "NOT_FOUND" | "INTERNAL_ERROR";
    message: string;
  };
}
