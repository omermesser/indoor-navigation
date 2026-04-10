import type {
  Building,
  EntityId,
  Floor,
  MapEdge,
  NodeBase,
  PoiNodeData,
  QrNodeData,
} from "./index.js";

export interface BuildingsResponse {
  buildings: Building[];
}

export interface FloorsResponse {
  floors: Floor[];
}

export interface FloorMapBaseResponse {
  floorId: EntityId;
  nodes: NodeBase[];
  edges: MapEdge[];
}

export interface FloorPoisResponse {
  floorId: EntityId;
  pois: PoiNodeData[];
}

export interface FloorAnchorsResponse {
  floorId: EntityId;
  anchors: QrNodeData[];
}

export interface ApiErrorPayload {
  error: {
    code: "BAD_REQUEST" | "NOT_FOUND" | "INTERNAL_ERROR";
    message: string;
  };
}
