export type ID = string;
export type EntityId = ID;

export interface Point {
  x: number;
  y: number;
}

export type NodeKind = "point" | "poi" | "qr" | "portal";

export interface MapEdgeGeometry {
  tension?: number;
  strokeWidth?: number;
}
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

export interface Floor {
  id: EntityId;
  buildingId: EntityId;
  level: number;
  name: string;
  pixelsPerMeter: number;
  metersPerPixel?: number;
  schemaVersion?: string;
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
}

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
};

export interface Building {
  id: EntityId;
  name: string;
  code?: string;
  address?: string;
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

export type PointOfInterest = PoiNodeData;

export type QrAnchor = QrNodeData;

export * from "./api-types.js";
