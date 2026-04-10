import type {
  Building,
  Floor,
  MapEdge,
  NodeBase,
  PoiNodeData,
  Room,
  Wall,
} from "@indoor/map-types";

type SeedPoi = PoiNodeData & { floorId: string };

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
    pixelsPerMeter: 35,
    schemaVersion: "v1",
  },
];

export const seededNodes: NodeBase[] = [
  {
    id: "n-elevator-entry",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 380, y: 250 },
  },
  {
    id: "n-hall-west",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 150, y: 250 },
  },
  {
    id: "n-hall-center",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 380, y: 250 },
  },
  {
    id: "n-hall-east",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 650, y: 250 },
  },
  {
    id: "n-room-101",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 120, y: 140 },
  },
  {
    id: "n-room-102",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 240, y: 140 },
  },
  {
    id: "n-reception",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 380, y: 140 },
  },
  {
    id: "n-room-103",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 500, y: 140 },
  },
  {
    id: "n-room-104",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 650, y: 140 },
  },
  {
    id: "n-room-105",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 130, y: 350 },
  },
  {
    id: "n-room-106",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 285, y: 350 },
  },
  {
    id: "n-room-107",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 440, y: 350 },
  },
  {
    id: "n-room-108",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 630, y: 350 },
  },
];

export const seededEdges: MapEdge[] = [
  {
    id: "e-hall-1",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-west",
    toNodeId: "n-hall-center",
    distanceMeters: 6.5,
  },
  {
    id: "e-hall-2",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-center",
    toNodeId: "n-hall-east",
    distanceMeters: 7.7,
  },
  {
    id: "e-entry-elevator",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-elevator-entry",
    toNodeId: "n-hall-center",
    distanceMeters: 0.5,
  },
  {
    id: "e-room-101",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-west",
    toNodeId: "n-room-101",
    distanceMeters: 3.2,
  },
  {
    id: "e-room-102",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-west",
    toNodeId: "n-room-102",
    distanceMeters: 3.1,
  },
  {
    id: "e-reception",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-center",
    toNodeId: "n-reception",
    distanceMeters: 3.1,
  },
  {
    id: "e-room-103",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-east",
    toNodeId: "n-room-103",
    distanceMeters: 3.1,
  },
  {
    id: "e-room-104",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-east",
    toNodeId: "n-room-104",
    distanceMeters: 3.0,
  },
  {
    id: "e-room-105",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-west",
    toNodeId: "n-room-105",
    distanceMeters: 3.2,
  },
  {
    id: "e-room-106",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-center",
    toNodeId: "n-room-106",
    distanceMeters: 3.2,
  },
  {
    id: "e-room-107",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-center",
    toNodeId: "n-room-107",
    distanceMeters: 3.2,
  },
  {
    id: "e-room-108",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "n-hall-east",
    toNodeId: "n-room-108",
    distanceMeters: 3.2,
  },
];

export const seededPois: SeedPoi[] = [
  {
    id: "poi-elevator-entry",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "n-elevator-entry",
    label: "From Elevator",
    category: "service",
    keywords: ["elevator", "entry", "arrival"],
  },
  {
    id: "poi-reception",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "n-reception",
    label: "Reception",
    category: "service",
    keywords: ["help", "front desk"],
  },
  {
    id: "poi-room-101",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "n-room-101",
    label: "Room 101",
    category: "meeting-room",
    keywords: ["meeting", "room"],
  },
];

export const seededRooms: Room[] = [
  {
    id: "room-101",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 101",
    sizeM2: 24,
    entryNodeIds: ["n-room-101"],
    outline: [
      { x: 60, y: 70 },
      { x: 180, y: 70 },
      { x: 180, y: 210 },
      { x: 60, y: 210 },
    ],
  },
  {
    id: "room-102",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 102",
    sizeM2: 24,
    entryNodeIds: ["n-room-102"],
    outline: [
      { x: 180, y: 70 },
      { x: 300, y: 70 },
      { x: 300, y: 210 },
      { x: 180, y: 210 },
    ],
  },
  {
    id: "room-reception",
    floorId: SEEDED_FLOOR_ID,
    name: "Reception",
    sizeM2: 32,
    entryNodeIds: ["n-reception"],
    outline: [
      { x: 300, y: 70 },
      { x: 460, y: 70 },
      { x: 460, y: 210 },
      { x: 300, y: 210 },
    ],
  },
  {
    id: "room-103",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 103",
    sizeM2: 24,
    entryNodeIds: ["n-room-103"],
    outline: [
      { x: 460, y: 70 },
      { x: 560, y: 70 },
      { x: 560, y: 210 },
      { x: 460, y: 210 },
    ],
  },
  {
    id: "room-104",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 104",
    sizeM2: 28,
    entryNodeIds: ["n-room-104"],
    outline: [
      { x: 560, y: 70 },
      { x: 740, y: 70 },
      { x: 740, y: 210 },
      { x: 560, y: 210 },
    ],
  },
  {
    id: "room-105",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 105",
    sizeM2: 26,
    entryNodeIds: ["n-room-105"],
    outline: [
      { x: 60, y: 280 },
      { x: 210, y: 280 },
      { x: 210, y: 420 },
      { x: 60, y: 420 },
    ],
  },
  {
    id: "room-106",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 106",
    sizeM2: 26,
    entryNodeIds: ["n-room-106"],
    outline: [
      { x: 210, y: 280 },
      { x: 360, y: 280 },
      { x: 360, y: 420 },
      { x: 210, y: 420 },
    ],
  },
  {
    id: "room-107",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 107",
    sizeM2: 26,
    entryNodeIds: ["n-room-107"],
    outline: [
      { x: 360, y: 280 },
      { x: 520, y: 280 },
      { x: 520, y: 420 },
      { x: 360, y: 420 },
    ],
  },
  {
    id: "room-108",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 108",
    sizeM2: 30,
    entryNodeIds: ["n-room-108"],
    outline: [
      { x: 520, y: 280 },
      { x: 740, y: 280 },
      { x: 740, y: 420 },
      { x: 520, y: 420 },
    ],
  },
];

export const seededWalls: Wall[] = [
  {
    id: "wall-floor-top",
    floorId: SEEDED_FLOOR_ID,
    points: [
      { x: 60, y: 70 },
      { x: 740, y: 70 },
    ],
    isBlocking: true,
  },
  {
    id: "wall-floor-right",
    floorId: SEEDED_FLOOR_ID,
    points: [
      { x: 740, y: 70 },
      { x: 740, y: 420 },
    ],
    isBlocking: true,
  },
  {
    id: "wall-floor-bottom",
    floorId: SEEDED_FLOOR_ID,
    points: [
      { x: 740, y: 420 },
      { x: 60, y: 420 },
    ],
    isBlocking: true,
  },
  {
    id: "wall-floor-left",
    floorId: SEEDED_FLOOR_ID,
    points: [
      { x: 60, y: 420 },
      { x: 60, y: 70 },
    ],
    isBlocking: true,
  },
];
