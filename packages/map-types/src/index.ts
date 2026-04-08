export type ID = string;
export type EntityId = ID;

export interface Point {
  x: number;
  y: number;
}

export type NodeKind = "point" | "poi" | "qr" | "portal";

export interface MapNode {
  id: ID;
  floorId: ID;
  kind: NodeKind;
  position: Point;
  label?: string;
}

export interface MapEdgeGeometry {
  tension?: number;
export type PortalKind =
  | "entrance"
  | "exit"
  | "stairs"
  | "elevator"
  | "escalator";

export type NodeBase = {
  id: ID;
  floorId: ID;
  position: Point;
};

export type NodeDataBase = {
  id: ID;
  nodeId: ID;
};

export type NodeData<D> = NodeDataBase & D;

export type Node<K extends NodeKind, D> = NodeBase & {
  kind: K;
  data: D;
};

export type PoiNodeData = NodeData<{
  label: string;
  category?: string;
  keywords?: string[];
}>;

export type QrNodeData = NodeData<{
  code: string;
  label?: string;
}>;

export type PortalNodeData = NodeData<{
  portalKind: PortalKind;
}>;

export type PointNode = Node<"point", undefined>;

export type PoiNode = Node<"poi", PoiNodeData>;

export type QrNode = Node<"qr", QrNodeData>;

export type PortalNode = Node<"portal", PortalNodeData>;

export type MapNode = PointNode | PoiNode | QrNode | PortalNode;

export type Building = {
  id: ID;
  name: string;
  floorIds: ID[];
};

export type FloorLevel = {
  id: ID;
  buildingId: ID;
  index: number;
  label: string;
};

export type EdgeGeometry = {
  // Visual stroke width in pixels when rendering editor edges
  strokeWidth?: number;
}

export interface MapEdge {
  id: ID;
  kind: "walk";
  floorId: ID;
  fromNodeId: ID;
  toNodeId: ID;
  distanceMeters: number;
  geometry?: MapEdgeGeometry;
}

export interface Wall {
  id: ID;
  floorId: ID;
  points: Point[];
  isBlocking: boolean;
}

export interface Room {
  id: ID;
  floorId: ID;
  name: string;
  sizeM2: number;
  entryNodeIds: ID[];
  outline?: Point[];
};

export type FloorMap = {
  id: ID;
  buildingId: ID;
  floorId: ID;
  name: string;
  metersPerPixel: number;
  nodes: MapNode[];
  edges: MapEdge[];
  walls: Wall[];
  rooms: Room[];
  updatedAt: string;
}

export interface Building {
  id: EntityId;
  name: string;
  code?: string;
  address?: string;
}

export interface Floor {
  id: EntityId;
  buildingId: EntityId;
  level: number;
  name: string;
  pixelsPerMeter: number;
  metersPerPixel?: number;
  schemaVersion?: string;
}

export interface GraphNode {
  id: EntityId;
  floorId: EntityId;
  x: number;
  y: number;
  label?: string;
  kind?: "hallway" | "room" | "portal" | "entrance" | "other" | NodeKind;
}

export interface GraphEdge {
  id: EntityId;
  floorId: EntityId;
  fromNodeId: EntityId;
  toNodeId: EntityId;
  distanceMeters: number;
  isBidirectional?: boolean;
}

export interface PointOfInterest {
  id: EntityId;
  floorId: EntityId;
  nodeId: EntityId;
  name: string;
  category?: string;
  keywords?: string[];
}

export interface QrAnchor {
  id: EntityId;
  floorId: EntityId;
  nodeId: EntityId;
  code: string;
  label?: string;
}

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
