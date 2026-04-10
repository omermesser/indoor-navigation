import type {
  Building,
  BuildingsResponse,
  Floor,
  FloorAnchorsResponse,
  FloorMap,
  FloorMapBaseResponse,
  FloorPoisResponse,
  FloorsResponse,
  MapEdge,
  MapNode,
  NodeBase,
  PoiNodeData,
  PortalKind,
  Point,
  QrNodeData,
  Room,
  Wall,
} from "@indoor/map-types";
import { Router } from "express";
import type { Request, Response } from "express";

import { badRequest, notFound } from "../errors.js";
import { getDb } from "../lib/mongodb.js";

const router = Router();

type MongoEntity = {
  _id?: unknown;
  id?: unknown;
  position?: unknown;
  geometry?: unknown;
  points?: unknown;
  outline?: unknown;
  [key: string]: unknown;
};

function coerceId(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    return "";
  }

  return value.trim();
}

function resolveId(document: MongoEntity): string {
  const explicitId = coerceId(document.id);
  if (explicitId) {
    return explicitId;
  }

  if (typeof document._id === "string") {
    return document._id;
  }

  if (
    document._id &&
    typeof document._id === "object" &&
    "toString" in document._id
  ) {
    return String(document._id);
  }

  return "";
}

function requiredParam(value: string | undefined, name: string): string {
  if (!value || value.trim().length === 0) {
    badRequest(`Missing required path param: ${name}`);
  }

  return value.trim();
}

function isPoint(value: unknown): value is Point {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Point).x === "number" &&
    typeof (value as Point).y === "number"
  );
}

function readPoint(value: unknown): Point | undefined {
  return isPoint(value) ? { x: value.x, y: value.y } : undefined;
}

function readPoints(value: unknown): Point[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const points = value
    .filter(isPoint)
    .map((point) => ({ x: point.x, y: point.y }));
  return points.length > 0 ? points : undefined;
}

function readMetersPerPixel(doc: MongoEntity): number {
  if (typeof doc.metersPerPixel === "number" && doc.metersPerPixel > 0) {
    return doc.metersPerPixel;
  }

  if (typeof doc.pixelsPerMeter === "number" && doc.pixelsPerMeter > 0) {
    return 1 / doc.pixelsPerMeter;
  }

  return 1;
}

function readNodeKind(value: unknown): MapNode["kind"] {
  if (
    value === "point" ||
    value === "poi" ||
    value === "qr" ||
    value === "portal"
  ) {
    return value;
  }

  if (
    value === "room" ||
    value === "hallway" ||
    value === "intersection" ||
    value === "other"
  ) {
    return "point";
  }

  if (value === "entrance") {
    return "portal";
  }

  return "point";
}

function readPortalKind(value: unknown): PortalKind {
  return value === "entrance" ||
    value === "exit" ||
    value === "stairs" ||
    value === "elevator" ||
    value === "escalator"
    ? value
    : "stairs";
}

function readEdgeGeometry(value: unknown): MapEdge["geometry"] {
  if (typeof value !== "object" || value === null) {
    return undefined;
  }

  const geometry = value as Record<string, unknown>;
  const result: NonNullable<MapEdge["geometry"]> = {};

  if (typeof geometry.tension === "number") {
    result.tension = geometry.tension;
  }

  if (typeof geometry.strokeWidth === "number") {
    result.strokeWidth = geometry.strokeWidth;
  }

  return Object.keys(result).length > 0 ? result : undefined;
}

type MapNodeDataByNodeId = {
  poiByNodeId: Map<string, PoiNodeData>;
  anchorByNodeId: Map<string, QrNodeData>;
};

function mapEditorNode(
  doc: MongoEntity,
  dataByNodeId: MapNodeDataByNodeId,
): MapNode {
  const nodeId = resolveId(doc);
  const floorId = coerceId(doc.floorId);
  const position = readPoint(doc.position) ?? {
    x: typeof doc.x === "number" ? doc.x : 0,
    y: typeof doc.y === "number" ? doc.y : 0,
  };
  const sourceKind = readNodeKind(doc.kind);
  const poiData = dataByNodeId.poiByNodeId.get(nodeId);
  const anchorData = dataByNodeId.anchorByNodeId.get(nodeId);

  if (anchorData) {
    return {
      id: nodeId,
      floorId,
      kind: "qr",
      position,
      data: anchorData,
    };
  }

  if (poiData) {
    return {
      id: nodeId,
      floorId,
      kind: "poi",
      position,
      data: poiData,
    };
  }

  if (sourceKind === "poi") {
    const keywords = Array.isArray(doc.keywords)
      ? doc.keywords.filter(
          (entry): entry is string => typeof entry === "string",
        )
      : undefined;

    return {
      id: nodeId,
      floorId,
      kind: "poi",
      position,
      data: {
        id: `poi-${nodeId}`,
        nodeId,
        label:
          typeof doc.label === "string" && doc.label.trim().length > 0
            ? doc.label
            : nodeId,
        category: typeof doc.category === "string" ? doc.category : undefined,
        keywords,
      },
    };
  }

  if (sourceKind === "qr") {
    return {
      id: nodeId,
      floorId,
      kind: "qr",
      position,
      data: {
        id: `qr-${nodeId}`,
        nodeId,
        code:
          typeof doc.code === "string" && doc.code.trim().length > 0
            ? doc.code
            : nodeId,
        label: typeof doc.label === "string" ? doc.label : undefined,
      },
    };
  }

  if (sourceKind === "portal") {
    const portalKindSource =
      doc.portalKind ?? (typeof doc.kind === "string" ? doc.kind : undefined);

    return {
      id: nodeId,
      floorId,
      kind: "portal",
      position,
      data: {
        id: `portal-${nodeId}`,
        nodeId,
        portalKind: readPortalKind(portalKindSource),
      },
    };
  }

  return {
    id: nodeId,
    floorId,
    kind: "point",
    position,
    data: undefined,
  };
}

function mapEditorEdge(doc: MongoEntity): MapEdge {
  return {
    id: resolveId(doc),
    kind: "walk",
    floorId: coerceId(doc.floorId),
    fromNodeId: coerceId(doc.fromNodeId),
    toNodeId: coerceId(doc.toNodeId),
    distanceMeters:
      typeof doc.distanceMeters === "number" ? doc.distanceMeters : 0,
    geometry: readEdgeGeometry(doc.geometry),
  };
}

function mapWall(doc: MongoEntity): Wall {
  return {
    id: resolveId(doc),
    floorId: coerceId(doc.floorId),
    points: readPoints(doc.points) ?? [],
    isBlocking: typeof doc.isBlocking === "boolean" ? doc.isBlocking : true,
  };
}

function mapRoom(doc: MongoEntity): Room {
  return {
    id: resolveId(doc),
    floorId: coerceId(doc.floorId),
    name: typeof doc.name === "string" ? doc.name : "",
    sizeM2: typeof doc.sizeM2 === "number" ? doc.sizeM2 : 0,
    entryNodeIds: Array.isArray(doc.entryNodeIds)
      ? doc.entryNodeIds.filter(
          (entry): entry is string => typeof entry === "string",
        )
      : [],
    outline: readPoints(doc.outline),
  };
}

function mapBuilding(doc: MongoEntity): Building {
  return {
    id: resolveId(doc),
    name: typeof doc.name === "string" ? doc.name : "",
    code: typeof doc.code === "string" ? doc.code : undefined,
    address: typeof doc.address === "string" ? doc.address : undefined,
  };
}

function mapFloor(doc: MongoEntity): Floor {
  const metersPerPixel = readMetersPerPixel(doc);

  return {
    id: resolveId(doc),
    buildingId: coerceId(doc.buildingId),
    level: typeof doc.level === "number" ? doc.level : 0,
    name: typeof doc.name === "string" ? doc.name : "",
    pixelsPerMeter:
      typeof doc.pixelsPerMeter === "number"
        ? doc.pixelsPerMeter
        : 1 / metersPerPixel,
    metersPerPixel,
    schemaVersion:
      typeof doc.schemaVersion === "string" ? doc.schemaVersion : undefined,
  };
}

function mapNode(doc: MongoEntity): NodeBase {
  const position = readPoint(doc.position) ?? {
    x: typeof doc.x === "number" ? doc.x : 0,
    y: typeof doc.y === "number" ? doc.y : 0,
  };

  return {
    id: resolveId(doc),
    floorId: coerceId(doc.floorId),
    position,
  };
}

function mapEdge(doc: MongoEntity): MapEdge {
  return {
    id: resolveId(doc),
    kind: "walk",
    floorId: coerceId(doc.floorId),
    fromNodeId: coerceId(doc.fromNodeId),
    toNodeId: coerceId(doc.toNodeId),
    distanceMeters:
      typeof doc.distanceMeters === "number" ? doc.distanceMeters : 0,
    geometry: readEdgeGeometry(doc.geometry),
  };
}

function mapPoi(doc: MongoEntity): PoiNodeData {
  const keywords = Array.isArray(doc.keywords)
    ? doc.keywords.filter((entry): entry is string => typeof entry === "string")
    : undefined;

  return {
    id: resolveId(doc),
    nodeId: coerceId(doc.nodeId),
    label:
      typeof doc.label === "string"
        ? doc.label
        : typeof doc.name === "string"
          ? doc.name
          : "",
    category: typeof doc.category === "string" ? doc.category : undefined,
    keywords,
  };
}

function mapAnchor(doc: MongoEntity): QrNodeData {
  return {
    id: resolveId(doc),
    nodeId: coerceId(doc.nodeId),
    code: typeof doc.code === "string" ? doc.code : "",
    label: typeof doc.label === "string" ? doc.label : undefined,
  };
}

function toFloorMap(doc: MongoEntity, floorId: string): FloorMap {
  return {
    id: resolveId(doc),
    buildingId: coerceId(doc.buildingId),
    floorId,
    name: typeof doc.name === "string" ? doc.name : "",
    metersPerPixel: readMetersPerPixel(doc),
    nodes: [],
    edges: [],
    walls: [],
    rooms: [],
    updatedAt:
      typeof doc.updatedAt === "string"
        ? doc.updatedAt
        : new Date().toISOString(),
  };
}

router.get("/buildings", async (_req, res) => {
  const db = await getDb();
  const documents = await db
    .collection("buildings")
    .find({})
    .sort({ name: 1 })
    .toArray();

  const payload: BuildingsResponse = {
    buildings: documents.map((doc) => mapBuilding(doc as MongoEntity)),
  };

  res.json(payload);
});

router.get("/buildings/:buildingId/floors", async (req, res) => {
  const buildingId = requiredParam(req.params.buildingId, "buildingId");
  const db = await getDb();

  const buildingDocument = await db
    .collection("buildings")
    .findOne({ id: buildingId });
  if (!buildingDocument) {
    notFound(`Building not found: ${buildingId}`);
  }

  const floorDocuments = await db
    .collection("floors")
    .find({ buildingId })
    .sort({ level: 1, name: 1 })
    .toArray();

  const payload: FloorsResponse = {
    floors: floorDocuments.map((doc) => mapFloor(doc as MongoEntity)),
  };

  res.json(payload);
});

async function handleFloorMapBase(
  req: Request<{ floorId: string }>,
  res: Response,
): Promise<void> {
  const floorId = requiredParam(req.params.floorId, "floorId");
  const db = await getDb();

  const floorDocument = await db.collection("floors").findOne({ id: floorId });
  if (!floorDocument) {
    notFound(`Floor not found: ${floorId}`);
  }

  const [nodeDocuments, edgeDocuments] = await Promise.all([
    db.collection("nodes").find({ floorId }).toArray(),
    db.collection("edges").find({ floorId }).toArray(),
  ]);

  const payload: FloorMapBaseResponse = {
    floorId,
    nodes: nodeDocuments.map((doc) => mapNode(doc as MongoEntity)),
    edges: edgeDocuments.map((doc) => mapEdge(doc as MongoEntity)),
  };

  res.json(payload);
}

router.get("/floors/:floorId/map-base", handleFloorMapBase);

router.get("/floors/:floorId/pois", async (req, res) => {
  const floorId = requiredParam(req.params.floorId, "floorId");
  const db = await getDb();

  const floorDocument = await db.collection("floors").findOne({ id: floorId });
  if (!floorDocument) {
    notFound(`Floor not found: ${floorId}`);
  }

  const poiDocuments = await db
    .collection("pois")
    .find({ floorId })
    .sort({ name: 1 })
    .toArray();

  const payload: FloorPoisResponse = {
    floorId,
    pois: poiDocuments.map((doc) => mapPoi(doc as MongoEntity)),
  };

  res.json(payload);
});

router.get("/floors/:floorId/anchors", async (req, res) => {
  const floorId = requiredParam(req.params.floorId, "floorId");
  const db = await getDb();

  const floorDocument = await db.collection("floors").findOne({ id: floorId });
  if (!floorDocument) {
    notFound(`Floor not found: ${floorId}`);
  }

  const anchorDocuments = await db
    .collection("qrAnchors")
    .find({ floorId })
    .toArray();

  const payload: FloorAnchorsResponse = {
    floorId,
    anchors: anchorDocuments.map((doc) => mapAnchor(doc as MongoEntity)),
  };

  res.json(payload);
});

router.get("/floors/:floorId/map", async (req, res) => {
  const floorId = requiredParam(req.params.floorId, "floorId");
  const db = await getDb();

  const floorDocument = await db.collection("floors").findOne({ id: floorId });
  if (!floorDocument) {
    notFound(`Floor not found: ${floorId}`);
  }

  const [
    nodeDocuments,
    edgeDocuments,
    wallDocuments,
    roomDocuments,
    poiDocuments,
    anchorDocuments,
  ] = await Promise.all([
    db.collection("nodes").find({ floorId }).toArray(),
    db.collection("edges").find({ floorId }).toArray(),
    db.collection("walls").find({ floorId }).toArray(),
    db.collection("rooms").find({ floorId }).toArray(),
    db.collection("pois").find({ floorId }).toArray(),
    db.collection("qrAnchors").find({ floorId }).toArray(),
  ]);

  const pois = poiDocuments.map((doc) => mapPoi(doc as MongoEntity));
  const anchors = anchorDocuments.map((doc) => mapAnchor(doc as MongoEntity));
  const dataByNodeId: MapNodeDataByNodeId = {
    poiByNodeId: new Map(pois.map((poi) => [poi.nodeId, poi])),
    anchorByNodeId: new Map(anchors.map((anchor) => [anchor.nodeId, anchor])),
  };

  const payload = {
    ...toFloorMap(floorDocument as MongoEntity, floorId),
    nodes: nodeDocuments.map((doc) =>
      mapEditorNode(doc as MongoEntity, dataByNodeId),
    ),
    edges: edgeDocuments.map((doc) => mapEditorEdge(doc as MongoEntity)),
    walls: wallDocuments.map((doc) => mapWall(doc as MongoEntity)),
    rooms: roomDocuments.map((doc) => mapRoom(doc as MongoEntity)),
  } satisfies FloorMap;

  res.json(payload);
});

export default router;
