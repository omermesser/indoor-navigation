export type ID = string;

export type Point = {
  x: number;
  y: number;
};

export type NodeKind = "point" | "poi" | "anchor" | "intersection" | "portal";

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

export type AnchorNodeData = NodeData<{
  code: string;
  label?: string;
}>;

export type PortalNodeData = NodeData<{
  portalKind: PortalKind;
}>;

export type PointNode = Node<"point", undefined>;

export type PoiNode = Node<"poi", PoiNodeData>;

export type AnchorNode = Node<"anchor", AnchorNodeData>;

export type IntersectionNode = Node<"intersection", undefined>;

export type PortalNode = Node<"portal", PortalNodeData>;

export type MapNode =
  | PointNode
  | PoiNode
  | AnchorNode
  | PortalNode
  | IntersectionNode;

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
