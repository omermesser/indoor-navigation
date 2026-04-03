import type {
  Building,
  Floor,
  GraphEdge,
  GraphNode,
  PointOfInterest,
} from "@indoor/map-types";

export const SEEDED_BUILDING_ID = "bldg-hq";
export const SEEDED_FLOOR_ID = "floor-hq-1";

export const seededBuildings: Building[] = [
  {
    id: SEEDED_BUILDING_ID,
    name: "HQ Building",
    code: "HQ",
    address: "1 Navigation St",
  },
];

export const seededFloors: Floor[] = [
  {
    id: SEEDED_FLOOR_ID,
    buildingId: SEEDED_BUILDING_ID,
    level: 1,
    name: "First Floor",
    mapImageUrl:
      "https://dummyimage.com/1200x800/e9eef4/4f5f73.png&text=HQ+Floor+1",
    pixelsPerMeter: 35,
    schemaVersion: "v1",
  },
];

export const seededNodes: GraphNode[] = [
  {
    id: "n-1",
    floorId: SEEDED_FLOOR_ID,
    x: 120,
    y: 140,
    kind: "entrance",
    label: "Entrance",
  },
  { id: "n-2", floorId: SEEDED_FLOOR_ID, x: 280, y: 140, kind: "hallway" },
  { id: "n-3", floorId: SEEDED_FLOOR_ID, x: 450, y: 140, kind: "hallway" },
  {
    id: "n-4",
    floorId: SEEDED_FLOOR_ID,
    x: 620,
    y: 140,
    kind: "room",
    label: "Room 101",
  },
  { id: "n-5", floorId: SEEDED_FLOOR_ID, x: 450, y: 300, kind: "hallway" },
  {
    id: "n-6",
    floorId: SEEDED_FLOOR_ID,
    x: 620,
    y: 300,
    kind: "room",
    label: "Cafe",
  },
  { id: "n-7", floorId: SEEDED_FLOOR_ID, x: 280, y: 300, kind: "hallway" },
  {
    id: "n-8",
    floorId: SEEDED_FLOOR_ID,
    x: 120,
    y: 300,
    kind: "room",
    label: "Reception",
  },
];

export const seededEdges: GraphEdge[] = [
  {
    id: "e-1",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-1",
    toNodeId: "n-2",
    distanceMeters: 4.5,
    isBidirectional: true,
  },
  {
    id: "e-2",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-2",
    toNodeId: "n-3",
    distanceMeters: 4.8,
    isBidirectional: true,
  },
  {
    id: "e-3",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-3",
    toNodeId: "n-4",
    distanceMeters: 4.8,
    isBidirectional: true,
  },
  {
    id: "e-4",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-3",
    toNodeId: "n-5",
    distanceMeters: 4.2,
    isBidirectional: true,
  },
  {
    id: "e-5",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-5",
    toNodeId: "n-6",
    distanceMeters: 4.8,
    isBidirectional: true,
  },
  {
    id: "e-6",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-5",
    toNodeId: "n-7",
    distanceMeters: 4.8,
    isBidirectional: true,
  },
  {
    id: "e-7",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-7",
    toNodeId: "n-8",
    distanceMeters: 4.5,
    isBidirectional: true,
  },
  {
    id: "e-8",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-2",
    toNodeId: "n-7",
    distanceMeters: 4.6,
    isBidirectional: true,
  },
];

export const seededPois: PointOfInterest[] = [
  {
    id: "poi-reception",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "n-8",
    name: "Reception",
    category: "service",
    keywords: ["help", "front desk"],
  },
  {
    id: "poi-cafe",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "n-6",
    name: "Cafe",
    category: "food",
    keywords: ["coffee", "snacks"],
  },
  {
    id: "poi-room-101",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "n-4",
    name: "Room 101",
    category: "meeting-room",
    keywords: ["meeting", "room"],
  },
];
