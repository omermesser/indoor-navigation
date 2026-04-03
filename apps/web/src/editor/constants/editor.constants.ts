import type { FloorMap, ID, NodeKind } from "@indoor/map-types";

export const NODE_KINDS: NodeKind[] = ["intersection", "room", "portal", "poi"];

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
      label: "Main Entrance",
    },
    {
      id: "node-hall",
      floorId: "floor-1",
      kind: "intersection",
      position: { x: 340, y: 320 },
      label: "Hall Junction",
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
      geometry: { tension: 0 },
    },
  ],
  walls: [],
  rooms: [],
  pois: [],
  qrAnchors: [],
  updatedAt: new Date().toISOString(),
};
