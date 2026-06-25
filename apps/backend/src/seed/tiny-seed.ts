import type {
  Building,
  Floor,
  PoiNodeData,
  PortalNodeData,
  Room,
  Wall,
} from "@indoor/map-types";

type SeedPoi = PoiNodeData & { floorId: string };

export const SEEDED_BUILDING_ID = "661f00000000000000000001";
export const SEEDED_FLOOR_ID = "661f00000000000000000002";
export const SEEDED_FLOOR2_ID = "661f00000000000000000020";
export const SEEDED_FLOOR3_ID = "661f00000000000000000030";

// Dev account that owns the seeded building. Buildings require an owner, so the
// sample map is assigned to this user; log in with these credentials to edit it.
// (User _id is a UUID string, not an ObjectId — upserted separately in seed-db.)
export const SEEDED_OWNER_ID = "00000000-0000-4000-8000-000000000001";
export const seededDevUser = {
  id: SEEDED_OWNER_ID,
  email: "dev@indoor.test",
  fullName: "Dev User",
  password: "devpass123",
};

export const seededBuildings: Building[] = [
  {
    id: SEEDED_BUILDING_ID,
    name: "Central Hospital",
    code: "CHT",
    address: "1 Medical Center Dr",
    ownerId: SEEDED_OWNER_ID,
  },
];

export const seededFloors: Floor[] = [
  {
    id: SEEDED_FLOOR_ID,
    buildingId: SEEDED_BUILDING_ID,
    level: 1,
    name: "Floor 1",
    metersPerPixel: 0.02857,
    schemaVersion: "v1",
  },
  {
    id: SEEDED_FLOOR2_ID,
    buildingId: SEEDED_BUILDING_ID,
    level: 2,
    name: "Floor 2",
    metersPerPixel: 0.02857,
    schemaVersion: "v1",
  },
  {
    id: SEEDED_FLOOR3_ID,
    buildingId: SEEDED_BUILDING_ID,
    level: 3,
    name: "Floor 3",
    metersPerPixel: 0.02857,
    schemaVersion: "v1",
  },
];

export const seededNodes: any[] = [
  // ── Floor 1: Emergency & Admissions ──────────────────────────────────────
  {
    id: "661f00000000000000000004",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 250, y: 680 },
    kind: "point",
  },
  {
    id: "661f00000000000000000005",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 250, y: 420 },
    kind: "point",
  },
  {
    id: "661f00000000000000000006",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 250, y: 150 },
    kind: "point",
  },
  {
    id: "661f00000000000000000007",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 140, y: 680 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000008",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 140, y: 560 },
    kind: "point",
  },
  {
    id: "661f00000000000000000009",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 140, y: 420 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000010",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 140, y: 300 },
    kind: "point",
  },
  {
    id: "661f00000000000000000011",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 140, y: 150 },
    kind: "point",
  },
  {
    id: "661f00000000000000000012",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 250, y: 620 },
    kind: "point",
  },
  {
    id: "661f00000000000000000013",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 250, y: 560 },
    kind: "point",
  },
  {
    id: "661f00000000000000000014",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 250, y: 400 },
    kind: "point",
  },
  {
    id: "661f00000000000000000015",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 250, y: 300 },
    kind: "point",
  },
  // Floor 1: tea places
  {
    id: "661f00000000000000000040",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 360, y: 620 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000041",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 360, y: 400 },
    kind: "poi",
  },
  // Floor 3: tea place
  {
    id: "661f00000000000000000042",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 200, y: 350 },
    kind: "poi",
  },
  // Floor 1 portals
  {
    id: "661f00000000000000000016",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 250, y: 60 },
    kind: "portal",
  },
  {
    id: "661f00000000000000000017",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 250, y: 740 },
    kind: "portal",
  },

  // ── Floor 2: Diagnostics ─────────────────────────────────────────────────
  {
    id: "661f00000000000000000021",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 130, y: 720 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000022",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 130, y: 470 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000023",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 130, y: 230 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000024",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 210, y: 720 },
    kind: "point",
  },
  {
    id: "661f00000000000000000025",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 210, y: 470 },
    kind: "point",
  },
  {
    id: "661f00000000000000000026",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 210, y: 230 },
    kind: "point",
  },
  {
    id: "661f00000000000000000027",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 210, y: 60 },
    kind: "portal",
  },
  {
    id: "661f00000000000000000028",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 210, y: 740 },
    kind: "portal",
  },

  // ── Floor 3: Treatment & Surgery ─────────────────────────────────────────
  {
    id: "661f00000000000000000031",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 100, y: 640 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000032",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 100, y: 270 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000033",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 170, y: 640 },
    kind: "point",
  },
  {
    id: "661f00000000000000000034",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 170, y: 350 },
    kind: "point",
  },
  {
    id: "661f00000000000000000035",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 170, y: 270 },
    kind: "point",
  },
  {
    id: "661f00000000000000000036",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 170, y: 60 },
    kind: "portal",
  },
  {
    id: "661f00000000000000000037",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 170, y: 740 },
    kind: "portal",
  },
];

// distanceMeters is computed in seed-db.ts from node positions × metersPerPixel.
const edge = (id: string, floorId: string, fromNodeId: string, toNodeId: string) => ({
  id,
  kind: "walk" as const,
  floorId,
  fromNodeId,
  toNodeId,
});

// Cross-floor portal connection. floorId / floorIds / distanceMeters are derived
// in seed-db.ts from the two endpoints' floors (see edgesWithComputedDistances).
const portalEdge = (id: string, fromNodeId: string, toNodeId: string) => ({
  id,
  kind: "portal" as const,
  fromNodeId,
  toNodeId,
});

const F1 = SEEDED_FLOOR_ID;
const F2 = SEEDED_FLOOR2_ID;
const F3 = SEEDED_FLOOR3_ID;

export const seededEdges: any[] = [
  // ── Floor 1 ──────────────────────────────────────────────────────────────
  // Main hallway corridor at y=250 (elevator → junctions → stairs).
  edge("661f00000000000000000101", F1, "661f00000000000000000017", "661f00000000000000000004"), // elevator → Emergency jct
  edge("661f00000000000000000102", F1, "661f00000000000000000004", "661f00000000000000000012"),
  edge("661f00000000000000000103", F1, "661f00000000000000000012", "661f00000000000000000013"),
  edge("661f00000000000000000104", F1, "661f00000000000000000013", "661f00000000000000000005"),
  edge("661f00000000000000000105", F1, "661f00000000000000000005", "661f00000000000000000014"),
  edge("661f00000000000000000106", F1, "661f00000000000000000014", "661f00000000000000000015"),
  edge("661f00000000000000000107", F1, "661f00000000000000000015", "661f00000000000000000006"),
  edge("661f00000000000000000108", F1, "661f00000000000000000006", "661f00000000000000000016"), // Waiting jct → stairs
  // Each room reaches the corridor with a straight door-drop (no room crossings).
  edge("661f00000000000000000141", F1, "661f00000000000000000004", "661f00000000000000000007"), // Emergency Entry
  edge("661f00000000000000000142", F1, "661f00000000000000000013", "661f00000000000000000008"), // Triage
  edge("661f00000000000000000143", F1, "661f00000000000000000005", "661f00000000000000000009"), // Reception
  edge("661f00000000000000000144", F1, "661f00000000000000000015", "661f00000000000000000010"), // Admissions
  edge("661f00000000000000000145", F1, "661f00000000000000000006", "661f00000000000000000011"), // Waiting Area
  edge("661f00000000000000000146", F1, "661f00000000000000000012", "661f00000000000000000040"), // Tea & Coffee Corner
  edge("661f00000000000000000147", F1, "661f00000000000000000014", "661f00000000000000000041"), // Cafeteria

  // ── Floor 2 ──────────────────────────────────────────────────────────────
  // Hallway corridor at y=210 (elevator → junctions → stairs).
  edge("661f00000000000000000111", F2, "661f00000000000000000028", "661f00000000000000000024"), // elevator → Radiology jct
  edge("661f00000000000000000112", F2, "661f00000000000000000024", "661f00000000000000000025"),
  edge("661f00000000000000000113", F2, "661f00000000000000000025", "661f00000000000000000026"),
  edge("661f00000000000000000114", F2, "661f00000000000000000026", "661f00000000000000000027"), // ICU jct → stairs
  // Room door-drops.
  edge("661f00000000000000000161", F2, "661f00000000000000000024", "661f00000000000000000021"), // Radiology
  edge("661f00000000000000000162", F2, "661f00000000000000000025", "661f00000000000000000022"), // Laboratory
  edge("661f00000000000000000163", F2, "661f00000000000000000026", "661f00000000000000000023"), // ICU

  // ── Floor 3 ──────────────────────────────────────────────────────────────
  // Hallway corridor at y=170 (elevator → junctions → stairs).
  edge("661f00000000000000000121", F3, "661f00000000000000000037", "661f00000000000000000033"), // elevator → OT jct
  edge("661f00000000000000000122", F3, "661f00000000000000000033", "661f00000000000000000034"),
  edge("661f00000000000000000123", F3, "661f00000000000000000034", "661f00000000000000000035"),
  edge("661f00000000000000000124", F3, "661f00000000000000000035", "661f00000000000000000036"), // Pharmacy jct → stairs
  // Room door-drops.
  edge("661f00000000000000000171", F3, "661f00000000000000000033", "661f00000000000000000031"), // Operating Theater
  edge("661f00000000000000000172", F3, "661f00000000000000000035", "661f00000000000000000032"), // Pharmacy
  edge("661f00000000000000000173", F3, "661f00000000000000000034", "661f00000000000000000042"), // Tea Garden

  // ── Cross-floor portals (stairs ↔ stairs, elevator ↔ elevator) ─────────────
  portalEdge("661f00000000000000000131", "661f00000000000000000016", "661f00000000000000000027"), // F1 stairs ↔ F2 stairs
  portalEdge("661f00000000000000000132", "661f00000000000000000027", "661f00000000000000000036"), // F2 stairs ↔ F3 stairs
  portalEdge("661f00000000000000000133", "661f00000000000000000017", "661f00000000000000000028"), // F1 elevator ↔ F2 elevator
  portalEdge("661f00000000000000000134", "661f00000000000000000028", "661f00000000000000000037"), // F2 elevator ↔ F3 elevator
];

export const seededPois: any[] = [
  // Floor 1
  {
    id: "661f00000000000000000201",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "661f00000000000000000007",
    label: "Emergency Entry",
    category: "emergency",
    keywords: ["emergency", "entry", "urgent"],
    tags: ["departments"],
  },
  {
    id: "661f00000000000000000202",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "661f00000000000000000009",
    label: "Reception",
    category: "service",
    keywords: ["help", "front desk"],
    tags: ["information", "rooms"],
  },
  // Floor 2
  {
    id: "661f00000000000000000211",
    floorId: SEEDED_FLOOR2_ID,
    nodeId: "661f00000000000000000021",
    label: "Radiology",
    category: "diagnostics",
    keywords: ["x-ray", "scan", "imaging"],
    tags: ["labs", "departments"],
  },
  {
    id: "661f00000000000000000212",
    floorId: SEEDED_FLOOR2_ID,
    nodeId: "661f00000000000000000022",
    label: "Laboratory",
    category: "diagnostics",
    keywords: ["lab", "blood test", "samples"],
    tags: ["labs"],
  },
  {
    id: "661f00000000000000000213",
    floorId: SEEDED_FLOOR2_ID,
    nodeId: "661f00000000000000000023",
    label: "ICU",
    category: "critical",
    keywords: ["intensive care", "critical"],
    tags: ["departments"],
  },
  // Floor 3
  {
    id: "661f00000000000000000221",
    floorId: SEEDED_FLOOR3_ID,
    nodeId: "661f00000000000000000031",
    label: "Operating Theater",
    category: "surgery",
    keywords: ["surgery", "operation", "OR"],
    tags: ["departments"],
  },
  {
    id: "661f00000000000000000222",
    floorId: SEEDED_FLOOR3_ID,
    nodeId: "661f00000000000000000032",
    label: "Pharmacy",
    category: "service",
    keywords: ["medicine", "drugs", "prescription"],
    tags: ["departments", "information"],
  },
  // Tea places (Floor 1 x2, Floor 3 x1)
  {
    id: "661f00000000000000000240",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "661f00000000000000000040",
    label: "Tea and Coffee Corner",
    category: "food",
    keywords: ["tea", "coffee", "drinks"],
    tags: ["food"],
  },
  {
    id: "661f00000000000000000241",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "661f00000000000000000041",
    label: "Cafeteria",
    category: "food",
    keywords: ["tea", "coffee", "food", "lunch"],
    tags: ["food"],
  },
  {
    id: "661f00000000000000000242",
    floorId: SEEDED_FLOOR3_ID,
    nodeId: "661f00000000000000000042",
    label: "Tea Garden",
    category: "relaxation",
    keywords: ["tea", "garden", "rest"],
    tags: ["food"],
  },
];

export const seededPortals: PortalNodeData[] = [
  // Floor 1
  { id: "661f00000000000000000601", nodeId: "661f00000000000000000016", portalKind: "stairs" },
  { id: "661f00000000000000000602", nodeId: "661f00000000000000000017", portalKind: "elevator" },
  // Floor 2
  { id: "661f00000000000000000603", nodeId: "661f00000000000000000027", portalKind: "stairs" },
  { id: "661f00000000000000000604", nodeId: "661f00000000000000000028", portalKind: "elevator" },
  // Floor 3
  { id: "661f00000000000000000605", nodeId: "661f00000000000000000036", portalKind: "stairs" },
  { id: "661f00000000000000000606", nodeId: "661f00000000000000000037", portalKind: "elevator" },
];

export const seededRooms: any[] = [
  // Floor 1: Emergency & Admissions
  {
    id: "661f00000000000000000301",
    floorId: SEEDED_FLOOR_ID,
    name: "Emergency Ward",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000007"],
    tags: ["departments", "rooms"],
    outline: [
      { x: 70, y: 740 },
      { x: 70, y: 620 },
      { x: 210, y: 620 },
      { x: 210, y: 740 },
    ],
  },
  {
    id: "661f00000000000000000302",
    floorId: SEEDED_FLOOR_ID,
    name: "Triage",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000008"],
    tags: ["departments", "rooms"],
    outline: [
      { x: 70, y: 620 },
      { x: 70, y: 500 },
      { x: 210, y: 500 },
      { x: 210, y: 620 },
    ],
  },
  {
    id: "661f00000000000000000303",
    floorId: SEEDED_FLOOR_ID,
    name: "Reception",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000009"],
    tags: ["information", "rooms"],
    outline: [
      { x: 70, y: 500 },
      { x: 70, y: 380 },
      { x: 210, y: 380 },
      { x: 210, y: 500 },
    ],
  },
  {
    id: "661f00000000000000000304",
    floorId: SEEDED_FLOOR_ID,
    name: "Admissions",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000010"],
    tags: ["departments", "rooms"],
    outline: [
      { x: 70, y: 380 },
      { x: 70, y: 260 },
      { x: 210, y: 260 },
      { x: 210, y: 380 },
    ],
  },
  {
    id: "661f00000000000000000305",
    floorId: SEEDED_FLOOR_ID,
    name: "Waiting Area",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000011"],
    tags: ["rooms"],
    outline: [
      { x: 70, y: 260 },
      { x: 70, y: 140 },
      { x: 210, y: 140 },
      { x: 210, y: 260 },
    ],
  },

  // Floor 2: Diagnostics
  {
    id: "661f00000000000000000311",
    floorId: SEEDED_FLOOR2_ID,
    name: "Radiology",
    sizeM2: 42,
    entryNodeIds: ["661f00000000000000000021"],
    tags: ["labs", "departments"],
    outline: [
      { x: 60, y: 740 },
      { x: 60, y: 530 },
      { x: 200, y: 530 },
      { x: 200, y: 740 },
    ],
  },
  {
    id: "661f00000000000000000312",
    floorId: SEEDED_FLOOR2_ID,
    name: "Laboratory",
    sizeM2: 42,
    entryNodeIds: ["661f00000000000000000022"],
    tags: ["labs"],
    outline: [
      { x: 60, y: 530 },
      { x: 60, y: 320 },
      { x: 200, y: 320 },
      { x: 200, y: 530 },
    ],
  },
  {
    id: "661f00000000000000000313",
    floorId: SEEDED_FLOOR2_ID,
    name: "ICU",
    sizeM2: 42,
    entryNodeIds: ["661f00000000000000000023"],
    tags: ["departments"],
    outline: [
      { x: 60, y: 320 },
      { x: 60, y: 80 },
      { x: 200, y: 80 },
      { x: 200, y: 320 },
    ],
  },

  // Floor 1: tea places
  {
    id: "661f00000000000000000340",
    floorId: SEEDED_FLOOR_ID,
    name: "Tea and Coffee Corner",
    sizeM2: 18,
    entryNodeIds: ["661f00000000000000000040"],
    tags: ["food"],
    outline: [
      { x: 280, y: 740 },
      { x: 280, y: 600 },
      { x: 400, y: 600 },
      { x: 400, y: 740 },
    ],
  },
  {
    id: "661f00000000000000000341",
    floorId: SEEDED_FLOOR_ID,
    name: "Cafeteria",
    sizeM2: 30,
    entryNodeIds: ["661f00000000000000000041"],
    tags: ["food"],
    outline: [
      { x: 280, y: 600 },
      { x: 280, y: 320 },
      { x: 400, y: 320 },
      { x: 400, y: 600 },
    ],
  },

  // Floor 3: Treatment & Surgery
  {
    id: "661f00000000000000000321",
    floorId: SEEDED_FLOOR3_ID,
    name: "Operating Theater",
    sizeM2: 56,
    entryNodeIds: ["661f00000000000000000031"],
    tags: ["departments"],
    outline: [
      { x: 50, y: 740 },
      { x: 50, y: 460 },
      { x: 160, y: 460 },
      { x: 160, y: 740 },
    ],
  },
  {
    id: "661f00000000000000000322",
    floorId: SEEDED_FLOOR3_ID,
    name: "Pharmacy",
    sizeM2: 56,
    entryNodeIds: ["661f00000000000000000032"],
    tags: ["departments", "information"],
    outline: [
      { x: 50, y: 460 },
      { x: 50, y: 80 },
      { x: 160, y: 80 },
      { x: 160, y: 460 },
    ],
  },
  // Floor 3: tea place
  {
    id: "661f00000000000000000342",
    floorId: SEEDED_FLOOR3_ID,
    name: "Tea Garden",
    sizeM2: 20,
    entryNodeIds: ["661f00000000000000000042"],
    tags: ["food"],
    outline: [
      { x: 170, y: 460 },
      { x: 170, y: 240 },
      { x: 270, y: 240 },
      { x: 270, y: 460 },
    ],
  },
];

export const seededWalls: any[] = [
  // Floor 1
  {
    id: "661f00000000000000000401",
    floorId: SEEDED_FLOOR_ID,
    points: [
      { x: 70, y: 740 },
      { x: 70, y: 60 },
    ],
    isBlocking: true,
  },
  // Floor 2
  {
    id: "661f00000000000000000411",
    floorId: SEEDED_FLOOR2_ID,
    points: [
      { x: 60, y: 740 },
      { x: 60, y: 80 },
    ],
    isBlocking: true,
  },
  // Floor 3
  {
    id: "661f00000000000000000421",
    floorId: SEEDED_FLOOR3_ID,
    points: [
      { x: 50, y: 740 },
      { x: 50, y: 80 },
    ],
    isBlocking: true,
  },
];
