import type { FloorMap, ID, NodeKind, PortalKind } from "@indoor/map-types";

export const ADDABLE_NODE_KINDS: Exclude<NodeKind, "point">[] = [
  "intersection",
  "portal",
  "poi",
  "anchor",
];

export const NODE_TOOL_ORDER: Array<
  "select" | Exclude<NodeKind, "point"> | "edge" | "wall" | "room"
> = [
  "select",
  "intersection",
  "portal",
  "poi",
  "anchor",
  "edge",
  "wall",
  "room",
];

export const DEFAULT_PORTAL_KIND: PortalKind = "entrance";

export const formatDistance = (meters: number): string =>
  `${meters.toFixed(1)}m`;

export const makeId = (prefix: string): ID => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
};

export const INITIAL_FLOOR_MAP: FloorMap = {
  id: "map-demo",
  buildingId: "building-a",
  floorId: "floor-1",
  name: "Ground Floor",
  metersPerPixel: 0.05,
  nodes: [
    {
      id: "node-entrance",
      floorId: "floor-1",
      kind: "portal",
      position: { x: 160, y: 320 },
      data: {
        id: "portal-data-entrance",
        nodeId: "node-entrance",
        portalKind: "entrance",
      },
    },
    {
      id: "node-hall",
      floorId: "floor-1",
      kind: "intersection",
      position: { x: 340, y: 320 },
      data: undefined,
    },
  ],
  edges: [
    {
      id: "edge-1",
      kind: "walk",
      floorId: "floor-1",
      fromNodeId: "node-entrance",
      toNodeId: "node-hall",
      distanceMeters: 9,
      geometry: { strokeWidth: 3 },
    },
  ],
  walls: [],
  rooms: [],
  updatedAt: new Date().toISOString(),
};
