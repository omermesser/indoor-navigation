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

export const SEEDED_BUILDING_ID = "661f00000000000000000001";
export const SEEDED_FLOOR_ID = "661f00000000000000000002";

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
    metersPerPixel: 0.02857,
    schemaVersion: "v1",
  },
];

export const seededNodes: any[] = [
  {
    id: "661f00000000000000000003",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 380, y: 250 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000004",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 150, y: 250 },
    kind: "point",
  },
  {
    id: "661f00000000000000000005",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 380, y: 250 },
    kind: "point",
  },
  {
    id: "661f00000000000000000006",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 650, y: 250 },
    kind: "point",
  },
  {
    id: "661f00000000000000000007",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 120, y: 140 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000008",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 240, y: 140 },
    kind: "point",
  },
  {
    id: "661f00000000000000000009",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 380, y: 140 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000010",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 500, y: 140 },
    kind: "point",
  },
  {
    id: "661f00000000000000000011",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 650, y: 140 },
    kind: "point",
  },
  {
    id: "661f00000000000000000012",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 130, y: 350 },
    kind: "point",
  },
  {
    id: "661f00000000000000000013",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 285, y: 350 },
    kind: "point",
  },
  {
    id: "661f00000000000000000014",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 440, y: 350 },
    kind: "point",
  },
  {
    id: "661f00000000000000000015",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 630, y: 350 },
    kind: "point",
  },
];

export const seededEdges: any[] = [
  {
    id: "661f00000000000000000101",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "661f00000000000000000004",
    toNodeId: "661f00000000000000000005",
    distanceMeters: 6.5,
  },
  {
    id: "661f00000000000000000102",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "661f00000000000000000005",
    toNodeId: "661f00000000000000000006",
    distanceMeters: 7.7,
  },
  {
    id: "661f00000000000000000103",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "661f00000000000000000003",
    toNodeId: "661f00000000000000000005",
    distanceMeters: 0.5,
  },
];

export const seededPois: any[] = [
  {
    id: "661f00000000000000000201",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "661f00000000000000000003",
    label: "From Elevator",
    category: "service",
    keywords: ["elevator", "entry", "arrival"],
  },
  {
    id: "661f00000000000000000202",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "661f00000000000000000009",
    label: "Reception",
    category: "service",
    keywords: ["help", "front desk"],
  },
];

export const seededRooms: any[] = [
  {
    id: "661f00000000000000000301",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 101",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000007"],
    outline: [
      { x: 60, y: 70 },
      { x: 180, y: 70 },
      { x: 180, y: 210 },
      { x: 60, y: 210 },
    ],
  },
  {
    id: "661f00000000000000000302",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 102",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000008"],
    outline: [
      { x: 180, y: 70 },
      { x: 300, y: 70 },
      { x: 300, y: 210 },
      { x: 180, y: 210 },
    ],
  },
  {
    id: "661f00000000000000000303",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 103",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000009"],
    outline: [
      { x: 300, y: 70 },
      { x: 420, y: 70 },
      { x: 420, y: 210 },
      { x: 300, y: 210 },
    ],
  },
  {
    id: "661f00000000000000000304",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 104",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000010"],
    outline: [
      { x: 420, y: 70 },
      { x: 540, y: 70 },
      { x: 540, y: 210 },
      { x: 420, y: 210 },
    ],
  },
  {
    id: "661f00000000000000000305",
    floorId: SEEDED_FLOOR_ID,
    name: "Room 105",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000011"],
    outline: [
      { x: 540, y: 70 },
      { x: 660, y: 70 },
      { x: 660, y: 210 },
      { x: 540, y: 210 },
    ],
  },
];

export const seededWalls: any[] = [
  {
    id: "661f00000000000000000401",
    floorId: SEEDED_FLOOR_ID,
    points: [
      { x: 60, y: 70 },
      { x: 740, y: 70 },
    ],
    isBlocking: true,
  },
];
