export type ID = string;

export type Point = {
  x: number;
  y: number;
};

export type NodeKind = "intersection" | "room" | "portal" | "poi";

export type PortalKind =
  | "entrance"
  | "exit"
  | "stairs"
  | "elevator"
  | "escalator";

export type PoiCategory =
  | "service"
  | "facility"
  | "transport"
  | "safety"
  | "accessibility";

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

export type MapNode = {
  id: ID;
  floorId: ID;
  kind: NodeKind;
  position: Point;
  label: string;
};

export type EdgeGeometry = {
  // Konva Line tension (0 = straight, higher = more curved)
  tension?: number;
  // Visual stroke width in pixels when rendering editor edges
  strokeWidth?: number;
};

export type WalkEdge = {
  id: ID;
  kind: "walk";
  floorId: ID;
  fromNodeId: ID;
  toNodeId: ID;
  distanceMeters: number;
  geometry?: EdgeGeometry;
};

export type PortalEdge = {
  id: ID;
  kind: "portal";
  portalKind: PortalKind;
  fromFloorId: ID;
  toFloorId: ID;
  fromNodeId: ID;
  toNodeId: ID;
  distanceMeters: number;
  geometry?: EdgeGeometry;
};

export type MapEdge = WalkEdge | PortalEdge;

export type Wall = {
  id: ID;
  floorId: ID;
  points: Point[];
  isBlocking: boolean;
};

export type Room = {
  id: ID;
  floorId: ID;
  name: string;
  sizeM2: number;
  entryNodeIds: ID[];
  outline?: Point[];
};

export type PointOfInterest = {
  id: ID;
  floorId: ID;
  nodeId: ID;
  category: PoiCategory;
  name: string;
};

export type QrAnchor = {
  id: ID;
  floorId: ID;
  nodeId: ID;
  qrValue: string;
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
  pois: PointOfInterest[];
  qrAnchors: QrAnchor[];
  updatedAt: string;
};
