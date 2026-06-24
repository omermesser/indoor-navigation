import type { Request, Response } from "express";
import { badRequest, conflict, notFound } from "../errors.js";
import { BuildingModel, FloorModel } from "../models/building-floor.js";
import { NodeModel, PoiModel, PortalModel } from "../models/node.js";
import { EdgeModel, WallModel, RoomModel } from "../models/map-entities.js";
import {
  FloorSchema,
  BuildingSchema,
  type Building,
  type BuildingsResponse,
  type BuildingPreview,
  type BuildingPreviewsResponse,
  type FloorsResponse,
  type FloorMap,
  type Floor,
  type MapNode,
  type SearchResponse,
  type SearchResult,
} from "@indoor/map-types";

// --- Helpers ---

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getAggregatedNodes(floorId: string): Promise<MapNode[]> {
  const nodes: MapNode[] = await NodeModel.aggregate([
    { $match: { floorId } },
    {
      $lookup: {
        from: "pois",
        localField: "_id",
        foreignField: "nodeId",
        as: "poiData",
      },
    },
    {
      $lookup: {
        from: "portals",
        localField: "_id",
        foreignField: "nodeId",
        as: "portalData",
      },
    },
    {
      $addFields: {
        id: { $toString: "$_id" },
        data: {
          $switch: {
            branches: [
              {
                case: { $eq: ["$kind", "poi"] },
                then: { $arrayElemAt: ["$poiData", 0] },
              },
              {
                case: { $eq: ["$kind", "portal"] },
                then: { $arrayElemAt: ["$portalData", 0] },
              },
            ],
            default: null,
          },
        },
      },
    },
    {
      $addFields: {
        data: {
          $cond: {
            if: { $ne: ["$data", null] },
            then: {
              $mergeObjects: [
                { id: { $toString: { $ifNull: ["$data._id", "$_id"] } } },
                "$data",
              ],
            },
            else: "$$REMOVE",
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        __v: 0,
        poiData: 0,
        portalData: 0,
        "data._id": 0,
        "data.__v": 0,
      },
    },
  ]);

  return nodes;
}

// --- Handlers ---

// Public + unfiltered: mobile navigation lists all buildings (no auth). The
// owner-scoped dashboard list is getMyBuildings instead.
export const getBuildings = async (
  _req: Request,
  res: Response<BuildingsResponse>,
) => {
  const buildings = await BuildingModel.find({}).sort({ name: 1 });
  res.json({ buildings });
};

export const getFloorsByBuilding = async (
  req: Request<{ buildingId: string }>,
  res: Response<FloorsResponse>,
) => {
  const { buildingId } = req.params;
  const floors = await FloorModel.find({ buildingId }).sort({
    level: 1,
    name: 1,
  });
  res.json({ floors });
};

type FloorLike = {
  id: string;
  buildingId: string;
  name: string;
  metersPerPixel: number;
};

// Assembles a single floor's full map (nodes incl. aggregated data, edges incl.
// cross-floor portal edges touching this floor, walls, rooms).
async function buildFloorMap(floor: FloorLike): Promise<FloorMap> {
  const floorId = floor.id;
  const [nodes, edges, walls, rooms] = await Promise.all([
    getAggregatedNodes(floorId),
    // Matches same-floor edges and cross-floor portal edges touching this floor
    // (indexed multikey lookup on floorIds).
    EdgeModel.find({ floorIds: floorId }),
    WallModel.find({ floorId }),
    RoomModel.find({ floorId }),
  ]);

  return {
    id: floor.id,
    buildingId: floor.buildingId,
    floorId: floor.id,
    name: floor.name,
    metersPerPixel: floor.metersPerPixel,
    nodes,
    edges,
    walls,
    rooms,
  };
}

export const getFloorMap = async (
  req: Request<{ floorId: string }>,
  res: Response<FloorMap>,
) => {
  const { floorId } = req.params;
  const floor = await FloorModel.findOne({ _id: floorId });
  if (!floor) notFound(`Floor not found: ${floorId}`);

  res.json(await buildFloorMap(floor!));
};

export const searchPlaces = async (
  req: Request<{}, {}, {}, { q?: string; tag?: string; buildingId?: string }>,
  res: Response<SearchResponse>,
) => {
  const q = ((req.query as { q?: string }).q ?? "").trim();
  const tag = ((req.query as { tag?: string }).tag ?? "").trim();
  const buildingId = ((req.query as { buildingId?: string }).buildingId ?? "").trim();

  if (!q && !tag) {
    res.json({ results: [] });
    return;
  }

  // Optional building scope: restrict matches to that building's floors. Mobile
  // passes this so search only covers the map the user has open.
  let floorScope: Set<string> | null = null;
  if (buildingId) {
    const scopeFloors = await FloorModel.find({ buildingId }, { _id: 1 });
    floorScope = new Set(scopeFloors.map((f) => f._id.toString()));
    if (floorScope.size === 0) {
      res.json({ results: [] });
      return;
    }
  }

  const substringRegex = q ? new RegExp(escapeRegex(q), "i") : null;

  const roomFilter = q ? { name: substringRegex } : { tags: tag };

  const poiMatchStage = q
    ? { $or: [{ label: substringRegex }, { keywords: substringRegex }] }
    : { tags: tag };

  const [allRooms, allPois] = await Promise.all([
    RoomModel.find(roomFilter),
    PoiModel.aggregate<{ id: string; label: string; floorId: string; nodeIdStr?: string; tags?: string[] }>([
      { $match: poiMatchStage },
      {
        $lookup: {
          from: "nodes",
          localField: "nodeId",
          foreignField: "_id",
          as: "node",
        },
      },
      {
        $addFields: {
          id: { $toString: "$_id" },
          floorId: { $arrayElemAt: ["$node.floorId", 0] },
          nodeIdStr: { $toString: "$nodeId" },
        },
      },
      { $project: { _id: 0, node: 0, nodeId: 0, __v: 0 } },
    ]),
  ]);

  const matchingRooms = floorScope
    ? allRooms.filter((r) => floorScope!.has(r.floorId))
    : allRooms;
  const matchingPois = floorScope
    ? allPois.filter((p) => p.floorId && floorScope!.has(p.floorId))
    : allPois;

  const allFloorIds = [
    ...matchingRooms.map((r) => r.floorId),
    ...matchingPois.map((p) => p.floorId).filter(Boolean),
  ];
  const uniqueFloorIds = [...new Set(allFloorIds)];

  if (uniqueFloorIds.length === 0) {
    res.json({ results: [] });
    return;
  }

  const validFloorIds = uniqueFloorIds.filter((id) =>
    /^[a-f\d]{24}$/i.test(id),
  );
  if (validFloorIds.length === 0) {
    res.json({ results: [] });
    return;
  }

  const floors = await FloorModel.find({ _id: { $in: validFloorIds } });
  const floorById = new Map(floors.map((f) => [f.id, f]));

  const uniqueBuildingIds = [...new Set(floors.map((f) => f.buildingId))];
  const buildings = await BuildingModel.find({ _id: { $in: uniqueBuildingIds } });
  const buildingById = new Map(buildings.map((b) => [b.id, b]));

  const seen = new Set<string>();
  const results: SearchResult[] = [];

  for (const room of matchingRooms) {
    const floor = floorById.get(room.floorId);
    if (!floor) continue;
    const building = buildingById.get(floor.buildingId);
    if (!building) continue;
    const dedupKey = `${room.name.toLowerCase()}:${room.floorId}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    results.push({ id: room.id, kind: "room", name: room.name, buildingName: building.name, floorName: floor.name, floorId: room.floorId, tags: room.tags ?? [] });
  }

  for (const poi of matchingPois) {
    if (!poi.floorId) continue;
    const floor = floorById.get(poi.floorId);
    if (!floor) continue;
    const building = buildingById.get(floor.buildingId);
    if (!building) continue;
    const dedupKey = `${poi.label.toLowerCase()}:${poi.floorId}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    results.push({ id: poi.id, kind: "poi", name: poi.label, buildingName: building.name, floorName: floor.name, floorId: poi.floorId, nodeId: poi.nodeIdStr, tags: poi.tags ?? [] });
  }

  res.json({ results });
};

// --- Floor CRUD ---

const CreateFloorSchema = FloorSchema.omit({ id: true, buildingId: true });
const UpdateFloorSchema = FloorSchema.omit({
  id: true,
  buildingId: true,
}).partial();

export const createFloor = async (
  req: Request<{ buildingId: string }>,
  res: Response<Floor>,
) => {
  const { buildingId } = req.params;
  const building = await BuildingModel.findById(buildingId);
  if (!building) notFound(`Building not found: ${buildingId}`);

  const result = CreateFloorSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid floor data: ${result.error.message}`);
  }

  const floorDoc = new FloorModel({ ...result.data, buildingId });
  await floorDoc.save();
  res.status(201).json(floorDoc);
};

export const updateFloor = async (
  req: Request<{ floorId: string }>,
  res: Response<Floor>,
) => {
  const result = UpdateFloorSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid floor data: ${result.error.message}`);
  }

  const floor = await FloorModel.findOneAndUpdate(
    { _id: req.params.floorId },
    result.data,
    { returnDocument: "after" },
  );
  if (!floor) notFound("Floor not found");
  res.json(floor);
};

export const deleteFloor = async (
  req: Request<{ floorId: string }>,
  res: Response<void>,
) => {
  const { floorId } = req.params;
  const floor = await FloorModel.findById(floorId);
  if (!floor) notFound(`Floor not found: ${floorId}`);

  // Refuse to delete a building's only floor.
  const floorCount = await FloorModel.countDocuments({
    buildingId: floor!.buildingId,
  });
  if (floorCount <= 1) {
    badRequest("Cannot delete the building's only floor");
  }

  // Cascade delete everything scoped to this floor (mirrors the seed cleanup).
  const nodes = await NodeModel.find({ floorId }, { _id: 1 });
  const nodeIds = nodes.map((n) => n._id.toString());

  await Promise.all([
    PoiModel.deleteMany({ nodeId: { $in: nodeIds } }),
    PortalModel.deleteMany({ nodeId: { $in: nodeIds } }),
    // Removes same-floor edges and cross-floor portal edges touching this floor.
    EdgeModel.deleteMany({ floorIds: floorId }),
    NodeModel.deleteMany({ floorId }),
    WallModel.deleteMany({ floorId }),
    RoomModel.deleteMany({ floorId }),
  ]);

  await FloorModel.deleteOne({ _id: floorId });
  res.status(204).end();
};

// --- Building CRUD (owner-scoped; all routes require auth) ---

const CreateBuildingSchema = BuildingSchema.omit({ id: true, ownerId: true });
const UpdateBuildingSchema = CreateBuildingSchema.partial();

// metersPerPixel for a brand-new building's starter floor. The user can adjust
// it per floor later in the editor; it only affects route distances once nodes
// are added.
const DEFAULT_FLOOR_METERS_PER_PIXEL = 0.05;

// Codes are matched/stored canonically (trimmed + uppercase) so "ch" and "CH"
// resolve to the same map and uniqueness holds regardless of casing.
function normalizeCode(code: string | undefined): string | undefined {
  const trimmed = code?.trim().toUpperCase();
  return trimmed ? trimmed : undefined;
}

async function assertCodeAvailable(
  code: string,
  exceptId?: string,
): Promise<void> {
  const filter: Record<string, unknown> = { code };
  if (exceptId) filter._id = { $ne: exceptId };
  if (await BuildingModel.findOne(filter)) {
    conflict("CODE_ALREADY_EXISTS", `Map code "${code}" is already in use.`);
  }
}

// A user can't have two maps with the same name (case-insensitive). Names are
// only unique per owner — different users may reuse a name.
async function assertNameAvailable(
  ownerId: string,
  name: string,
  exceptId?: string,
): Promise<void> {
  const filter: Record<string, unknown> = {
    ownerId,
    name: new RegExp(`^${escapeRegex(name)}$`, "i"),
  };
  if (exceptId) filter._id = { $ne: exceptId };
  if (await BuildingModel.findOne(filter)) {
    conflict("NAME_ALREADY_EXISTS", `You already have a map named "${name}".`);
  }
}

export const createBuilding = async (req: Request, res: Response<Building>) => {
  const result = CreateBuildingSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid building data: ${result.error.message}`);
  }

  const name = result.data.name.trim();
  await assertNameAvailable(req.user!.id, name);

  const code = normalizeCode(result.data.code);
  if (code) await assertCodeAvailable(code);

  const building = new BuildingModel({
    ...result.data,
    name,
    code,
    ownerId: req.user!.id,
  });
  await building.save();

  // Give the new map a starter floor so the editor has something to load.
  await new FloorModel({
    buildingId: building.id,
    level: 0,
    name: "Ground floor",
    metersPerPixel: DEFAULT_FLOOR_METERS_PER_PIXEL,
    schemaVersion: "v1",
  }).save();

  res.status(201).json(building);
};

export const getMyBuildings = async (
  req: Request,
  res: Response<BuildingsResponse>,
) => {
  const buildings = await BuildingModel.find({ ownerId: req.user!.id }).sort({
    name: 1,
  });
  res.json({ buildings });
};

// Minimal, batched graph previews for the dashboard cards: for each owned
// building, the lowest-level floor's node positions and edges (as index pairs).
// No POI/portal joins, walls, rooms, distances or geometry — ~5 indexed queries
// total regardless of building count.
export const getMyBuildingPreviews = async (
  req: Request,
  res: Response<BuildingPreviewsResponse>,
) => {
  const buildings = await BuildingModel.find({ ownerId: req.user!.id });
  const buildingIds = buildings.map((b) => b.id);
  if (buildingIds.length === 0) {
    res.json({ previews: [] });
    return;
  }

  // One representative floor per building: the lowest level (first auto-created).
  const floors = await FloorModel.find({
    buildingId: { $in: buildingIds },
  }).sort({ level: 1 });
  const floorByBuilding = new Map<string, string>();
  for (const floor of floors) {
    if (!floorByBuilding.has(floor.buildingId)) {
      floorByBuilding.set(floor.buildingId, floor.id);
    }
  }
  const floorIds = [...floorByBuilding.values()];

  const [nodeDocs, edgeDocs, wallDocs, roomDocs] = await Promise.all([
    NodeModel.find(
      { floorId: { $in: floorIds } },
      { position: 1, floorId: 1, kind: 1 },
    ),
    EdgeModel.find(
      { floorIds: { $in: floorIds } },
      { fromNodeId: 1, toNodeId: 1, floorId: 1 },
    ),
    WallModel.find({ floorId: { $in: floorIds } }, { points: 1, floorId: 1 }),
    RoomModel.find({ floorId: { $in: floorIds } }, { outline: 1, floorId: 1 }),
  ]);

  // Group nodes per floor, preserving order and recording node id → index.
  // Node kind is encoded as 0 = point, 1 = poi, 2 = portal for the preview.
  const kindCode: Record<string, number> = { point: 0, poi: 1, portal: 2 };
  const nodesByFloor = new Map<
    string,
    { coords: [number, number, number][]; index: Map<string, number> }
  >();
  for (const node of nodeDocs) {
    let bucket = nodesByFloor.get(node.floorId);
    if (!bucket) {
      bucket = { coords: [], index: new Map() };
      nodesByFloor.set(node.floorId, bucket);
    }
    bucket.index.set(node.id, bucket.coords.length);
    bucket.coords.push([
      Math.round(node.position.x),
      Math.round(node.position.y),
      kindCode[node.kind] ?? 0,
    ]);
  }

  // Group edges per floor as index pairs, dropping any edge whose endpoints
  // aren't both on that floor (e.g. cross-floor portal edges).
  const edgesByFloor = new Map<string, [number, number][]>();
  for (const edge of edgeDocs) {
    const bucket = nodesByFloor.get(edge.floorId);
    if (!bucket) continue;
    const from = bucket.index.get(edge.fromNodeId);
    const to = bucket.index.get(edge.toNodeId);
    if (from === undefined || to === undefined) continue;
    const list = edgesByFloor.get(edge.floorId) ?? [];
    list.push([from, to]);
    edgesByFloor.set(edge.floorId, list);
  }

  const round = (pt: { x: number; y: number }): [number, number] => [
    Math.round(pt.x),
    Math.round(pt.y),
  ];

  // Wall polylines (>= 2 points) and room outline polygons (>= 3 points) per floor.
  const wallsByFloor = new Map<string, [number, number][][]>();
  for (const wall of wallDocs) {
    if (!wall.points || wall.points.length < 2) continue;
    const list = wallsByFloor.get(wall.floorId) ?? [];
    list.push(wall.points.map(round));
    wallsByFloor.set(wall.floorId, list);
  }
  const roomsByFloor = new Map<string, [number, number][][]>();
  for (const room of roomDocs) {
    if (!room.outline || room.outline.length < 3) continue;
    const list = roomsByFloor.get(room.floorId) ?? [];
    list.push(room.outline.map(round));
    roomsByFloor.set(room.floorId, list);
  }

  const previews: BuildingPreview[] = buildings.map((building) => {
    const floorId = floorByBuilding.get(building.id);
    const bucket = floorId ? nodesByFloor.get(floorId) : undefined;
    return {
      buildingId: building.id,
      nodes: bucket?.coords ?? [],
      edges: (floorId ? edgesByFloor.get(floorId) : undefined) ?? [],
      walls: (floorId ? wallsByFloor.get(floorId) : undefined) ?? [],
      rooms: (floorId ? roomsByFloor.get(floorId) : undefined) ?? [],
    };
  });

  res.json({ previews });
};

export const updateBuilding = async (
  req: Request<{ buildingId: string }>,
  res: Response<Building>,
) => {
  const result = UpdateBuildingSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid building data: ${result.error.message}`);
  }

  const patch = { ...result.data };
  if (typeof patch.name === "string") {
    const name = patch.name.trim();
    await assertNameAvailable(req.user!.id, name, req.params.buildingId);
    patch.name = name;
  }
  if ("code" in patch) {
    const code = normalizeCode(patch.code);
    if (code) {
      await assertCodeAvailable(code, req.params.buildingId);
      patch.code = code;
    } else {
      // Empty/blank code on update → leave the existing code unchanged.
      delete patch.code;
    }
  }

  const building = await BuildingModel.findOneAndUpdate(
    { _id: req.params.buildingId },
    patch,
    { returnDocument: "after" },
  );
  if (!building) notFound("Building not found");
  res.json(building);
};

// --- Public building lookups (used by mobile to open a map by id or code) ---

export const getBuildingById = async (
  req: Request<{ buildingId: string }>,
  res: Response<Building>,
) => {
  const building = await BuildingModel.findById(req.params.buildingId);
  if (!building) notFound(`Building not found: ${req.params.buildingId}`);
  res.json(building!);
};

export const getBuildingByCode = async (
  req: Request<{ code: string }>,
  res: Response<Building>,
) => {
  const code = normalizeCode(req.params.code);
  if (!code) notFound("Building not found");
  const building = await BuildingModel.findOne({ code });
  if (!building) notFound(`No map found for code: ${code}`);
  res.json(building!);
};

export const deleteBuilding = async (
  req: Request<{ buildingId: string }>,
  res: Response<void>,
) => {
  const { buildingId } = req.params;

  // Cascade-delete every floor of the building and all floor-scoped entities
  // (mirrors deleteFloor's cleanup, generalized to all the building's floors).
  const floors = await FloorModel.find({ buildingId }, { _id: 1 });
  const floorIds = floors.map((f) => f._id.toString());

  if (floorIds.length > 0) {
    const nodes = await NodeModel.find({ floorId: { $in: floorIds } }, { _id: 1 });
    const nodeIds = nodes.map((n) => n._id.toString());

    await Promise.all([
      PoiModel.deleteMany({ nodeId: { $in: nodeIds } }),
      PortalModel.deleteMany({ nodeId: { $in: nodeIds } }),
      EdgeModel.deleteMany({ floorIds: { $in: floorIds } }),
      NodeModel.deleteMany({ floorId: { $in: floorIds } }),
      WallModel.deleteMany({ floorId: { $in: floorIds } }),
      RoomModel.deleteMany({ floorId: { $in: floorIds } }),
      FloorModel.deleteMany({ buildingId }),
    ]);
  }

  await BuildingModel.deleteOne({ _id: buildingId });
  res.status(204).end();
};
