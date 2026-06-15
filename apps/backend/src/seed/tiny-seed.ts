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

export const seededBuildings: Building[] = [
  {
    id: SEEDED_BUILDING_ID,
    name: "Central Hospital",
    code: "CH",
    address: "1 Medical Center Dr",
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
    id: "661f00000000000000000003",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 380, y: 250 },
    kind: "point",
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
  // Floor 1: tea places
  {
    id: "661f00000000000000000040",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 180, y: 360 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000041",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 400, y: 360 },
    kind: "poi",
  },
  // Floor 3: tea place
  {
    id: "661f00000000000000000042",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 450, y: 200 },
    kind: "poi",
  },
  // Floor 1 portals
  {
    id: "661f00000000000000000016",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 740, y: 250 },
    kind: "portal",
  },
  {
    id: "661f00000000000000000017",
    floorId: SEEDED_FLOOR_ID,
    position: { x: 60, y: 250 },
    kind: "portal",
  },

  // ── Floor 2: Diagnostics ─────────────────────────────────────────────────
  {
    id: "661f00000000000000000021",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 80, y: 130 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000022",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 330, y: 130 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000023",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 570, y: 130 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000024",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 200, y: 210 },
    kind: "point",
  },
  {
    id: "661f00000000000000000025",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 400, y: 210 },
    kind: "point",
  },
  {
    id: "661f00000000000000000026",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 630, y: 210 },
    kind: "point",
  },
  {
    id: "661f00000000000000000027",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 740, y: 210 },
    kind: "portal",
  },
  {
    id: "661f00000000000000000028",
    floorId: SEEDED_FLOOR2_ID,
    position: { x: 60, y: 210 },
    kind: "portal",
  },

  // ── Floor 3: Treatment & Surgery ─────────────────────────────────────────
  {
    id: "661f00000000000000000031",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 160, y: 100 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000032",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 530, y: 100 },
    kind: "poi",
  },
  {
    id: "661f00000000000000000033",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 200, y: 170 },
    kind: "point",
  },
  {
    id: "661f00000000000000000034",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 450, y: 170 },
    kind: "point",
  },
  {
    id: "661f00000000000000000035",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 660, y: 170 },
    kind: "point",
  },
  {
    id: "661f00000000000000000036",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 740, y: 170 },
    kind: "portal",
  },
  {
    id: "661f00000000000000000037",
    floorId: SEEDED_FLOOR3_ID,
    position: { x: 60, y: 170 },
    kind: "portal",
  },
];

export const seededEdges: any[] = [
  // Floor 1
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
  // Floor 1 portal connections
  {
    id: "661f00000000000000000131",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "661f00000000000000000017", // elevator
    toNodeId: "661f00000000000000000004",   // hallway near Room 101
    distanceMeters: 2.6,
  },
  {
    id: "661f00000000000000000132",
    kind: "walk",
    floorId: SEEDED_FLOOR_ID,
    fromNodeId: "661f00000000000000000016", // stairs
    toNodeId: "661f00000000000000000006",   // hallway near Waiting Area
    distanceMeters: 2.6,
  },
  // Floor 2
  {
    id: "661f00000000000000000111",
    kind: "walk",
    floorId: SEEDED_FLOOR2_ID,
    fromNodeId: "661f00000000000000000024",
    toNodeId: "661f00000000000000000025",
    distanceMeters: 6.0,
  },
  {
    id: "661f00000000000000000112",
    kind: "walk",
    floorId: SEEDED_FLOOR2_ID,
    fromNodeId: "661f00000000000000000025",
    toNodeId: "661f00000000000000000026",
    distanceMeters: 6.5,
  },
  // Floor 2 portal connections
  {
    id: "661f00000000000000000133",
    kind: "walk",
    floorId: SEEDED_FLOOR2_ID,
    fromNodeId: "661f00000000000000000028", // elevator
    toNodeId: "661f00000000000000000024",   // hallway left
    distanceMeters: 4.0,
  },
  {
    id: "661f00000000000000000134",
    kind: "walk",
    floorId: SEEDED_FLOOR2_ID,
    fromNodeId: "661f00000000000000000027", // stairs
    toNodeId: "661f00000000000000000026",   // hallway right
    distanceMeters: 3.1,
  },
  // Floor 3
  {
    id: "661f00000000000000000121",
    kind: "walk",
    floorId: SEEDED_FLOOR3_ID,
    fromNodeId: "661f00000000000000000033",
    toNodeId: "661f00000000000000000034",
    distanceMeters: 7.5,
  },
  {
    id: "661f00000000000000000122",
    kind: "walk",
    floorId: SEEDED_FLOOR3_ID,
    fromNodeId: "661f00000000000000000034",
    toNodeId: "661f00000000000000000035",
    distanceMeters: 6.0,
  },
  // Floor 3 portal connections
  {
    id: "661f00000000000000000135",
    kind: "walk",
    floorId: SEEDED_FLOOR3_ID,
    fromNodeId: "661f00000000000000000037", // elevator
    toNodeId: "661f00000000000000000033",   // hallway left
    distanceMeters: 4.0,
  },
  {
    id: "661f00000000000000000136",
    kind: "walk",
    floorId: SEEDED_FLOOR3_ID,
    fromNodeId: "661f00000000000000000036", // stairs
    toNodeId: "661f00000000000000000035",   // hallway right
    distanceMeters: 2.6,
  },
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
  },
  {
    id: "661f00000000000000000202",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "661f00000000000000000009",
    label: "Reception",
    category: "service",
    keywords: ["help", "front desk"],
  },
  // Floor 2
  {
    id: "661f00000000000000000211",
    floorId: SEEDED_FLOOR2_ID,
    nodeId: "661f00000000000000000021",
    label: "Radiology",
    category: "diagnostics",
    keywords: ["x-ray", "scan", "imaging"],
  },
  {
    id: "661f00000000000000000212",
    floorId: SEEDED_FLOOR2_ID,
    nodeId: "661f00000000000000000022",
    label: "Laboratory",
    category: "diagnostics",
    keywords: ["lab", "blood test", "samples"],
  },
  {
    id: "661f00000000000000000213",
    floorId: SEEDED_FLOOR2_ID,
    nodeId: "661f00000000000000000023",
    label: "ICU",
    category: "critical",
    keywords: ["intensive care", "critical"],
  },
  // Floor 3
  {
    id: "661f00000000000000000221",
    floorId: SEEDED_FLOOR3_ID,
    nodeId: "661f00000000000000000031",
    label: "Operating Theater",
    category: "surgery",
    keywords: ["surgery", "operation", "OR"],
  },
  {
    id: "661f00000000000000000222",
    floorId: SEEDED_FLOOR3_ID,
    nodeId: "661f00000000000000000032",
    label: "Pharmacy",
    category: "service",
    keywords: ["medicine", "drugs", "prescription"],
  },
  // Tea places (Floor 1 x2, Floor 3 x1)
  {
    id: "661f00000000000000000240",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "661f00000000000000000040",
    label: "Tea and Coffee Corner",
    category: "food",
    keywords: ["tea", "coffee", "drinks"],
  },
  {
    id: "661f00000000000000000241",
    floorId: SEEDED_FLOOR_ID,
    nodeId: "661f00000000000000000041",
    label: "Cafeteria",
    category: "food",
    keywords: ["tea", "coffee", "food", "lunch"],
  },
  {
    id: "661f00000000000000000242",
    floorId: SEEDED_FLOOR3_ID,
    nodeId: "661f00000000000000000042",
    label: "Tea Garden",
    category: "relaxation",
    keywords: ["tea", "garden", "rest"],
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
    name: "Triage",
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
    name: "Reception",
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
    name: "Admissions",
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
    name: "Waiting Area",
    sizeM2: 24,
    entryNodeIds: ["661f00000000000000000011"],
    outline: [
      { x: 540, y: 70 },
      { x: 660, y: 70 },
      { x: 660, y: 210 },
      { x: 540, y: 210 },
    ],
  },

  // Floor 2: Diagnostics
  {
    id: "661f00000000000000000311",
    floorId: SEEDED_FLOOR2_ID,
    name: "Radiology",
    sizeM2: 42,
    entryNodeIds: ["661f00000000000000000021"],
    outline: [
      { x: 60, y: 60 },
      { x: 270, y: 60 },
      { x: 270, y: 200 },
      { x: 60, y: 200 },
    ],
  },
  {
    id: "661f00000000000000000312",
    floorId: SEEDED_FLOOR2_ID,
    name: "Laboratory",
    sizeM2: 42,
    entryNodeIds: ["661f00000000000000000022"],
    outline: [
      { x: 270, y: 60 },
      { x: 480, y: 60 },
      { x: 480, y: 200 },
      { x: 270, y: 200 },
    ],
  },
  {
    id: "661f00000000000000000313",
    floorId: SEEDED_FLOOR2_ID,
    name: "ICU",
    sizeM2: 42,
    entryNodeIds: ["661f00000000000000000023"],
    outline: [
      { x: 480, y: 60 },
      { x: 720, y: 60 },
      { x: 720, y: 200 },
      { x: 480, y: 200 },
    ],
  },

  // Floor 1: tea places
  {
    id: "661f00000000000000000340",
    floorId: SEEDED_FLOOR_ID,
    name: "Tea and Coffee Corner",
    sizeM2: 18,
    entryNodeIds: ["661f00000000000000000040"],
    outline: [
      { x: 60, y: 280 },
      { x: 200, y: 280 },
      { x: 200, y: 400 },
      { x: 60, y: 400 },
    ],
  },
  {
    id: "661f00000000000000000341",
    floorId: SEEDED_FLOOR_ID,
    name: "Cafeteria",
    sizeM2: 30,
    entryNodeIds: ["661f00000000000000000041"],
    outline: [
      { x: 200, y: 280 },
      { x: 480, y: 280 },
      { x: 480, y: 400 },
      { x: 200, y: 400 },
    ],
  },

  // Floor 3: Treatment & Surgery
  {
    id: "661f00000000000000000321",
    floorId: SEEDED_FLOOR3_ID,
    name: "Operating Theater",
    sizeM2: 56,
    entryNodeIds: ["661f00000000000000000031"],
    outline: [
      { x: 60, y: 50 },
      { x: 340, y: 50 },
      { x: 340, y: 160 },
      { x: 60, y: 160 },
    ],
  },
  {
    id: "661f00000000000000000322",
    floorId: SEEDED_FLOOR3_ID,
    name: "Pharmacy",
    sizeM2: 56,
    entryNodeIds: ["661f00000000000000000032"],
    outline: [
      { x: 340, y: 50 },
      { x: 720, y: 50 },
      { x: 720, y: 160 },
      { x: 340, y: 160 },
    ],
  },
  // Floor 3: tea place
  {
    id: "661f00000000000000000342",
    floorId: SEEDED_FLOOR3_ID,
    name: "Tea Garden",
    sizeM2: 20,
    entryNodeIds: ["661f00000000000000000042"],
    outline: [
      { x: 340, y: 170 },
      { x: 560, y: 170 },
      { x: 560, y: 270 },
      { x: 340, y: 270 },
    ],
  },
];

export const seededWalls: any[] = [
  // Floor 1
  {
    id: "661f00000000000000000401",
    floorId: SEEDED_FLOOR_ID,
    points: [
      { x: 60, y: 70 },
      { x: 740, y: 70 },
    ],
    isBlocking: true,
  },
  // Floor 2
  {
    id: "661f00000000000000000411",
    floorId: SEEDED_FLOOR2_ID,
    points: [
      { x: 60, y: 60 },
      { x: 720, y: 60 },
    ],
    isBlocking: true,
  },
  // Floor 3
  {
    id: "661f00000000000000000421",
    floorId: SEEDED_FLOOR3_ID,
    points: [
      { x: 60, y: 50 },
      { x: 720, y: 50 },
    ],
    isBlocking: true,
  },
];
