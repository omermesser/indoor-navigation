import type { FloorMap, ID, PortalKind } from "@indoor/map-types";
import type { Tool } from "../types";

export const NODE_TOOL_ORDER: Tool[] = [
  "select",
  "poi",
  "edge",
  "qr",
  "point",
  "portal",
  "room",
  "wall",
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
  id: "simple-test-map",
  buildingId: "test-building",
  floorId: "Ground Floor",
  name: "My Graph",
  metersPerPixel: 0.05,
  nodes: [
    {
      id: "node-a",
      floorId: "Ground Floor",
      kind: "point",
      position: { x: 200, y: 300 },
      data: undefined,
    },
    {
      id: "node-b",
      floorId: "Ground Floor",
      kind: "point",
      position: { x: 600, y: 300 },
      data: undefined,
    },
  ],
  edges: [
    {
      id: "edge-a-b",
      kind: "walk",
      floorId: "Ground Floor",
      fromNodeId: "node-a",
      toNodeId: "node-b",
      distanceMeters: 10,
      geometry: { strokeWidth: 3 },
    },
  ],
  walls: [],
  rooms: [],
  pois: [],
  qrAnchors: [],
  updatedAt: new Date().toISOString(),
};
