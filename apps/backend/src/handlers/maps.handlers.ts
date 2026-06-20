import type { Request, Response } from "express";
import { badRequest, notFound } from "../errors.js";
import { BuildingModel, FloorModel } from "../models/building-floor.js";
import { NodeModel, PoiModel, PortalModel } from "../models/node.js";
import { EdgeModel, WallModel, RoomModel } from "../models/map-entities.js";
import {
  FloorSchema,
  type BuildingsResponse,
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
  req: Request<{}, {}, {}, { q?: string; tag?: string }>,
  res: Response<SearchResponse>,
) => {
  const q = ((req.query as { q?: string }).q ?? "").trim();
  const tag = ((req.query as { tag?: string }).tag ?? "").trim();

  if (!q && !tag) {
    res.json({ results: [] });
    return;
  }

  const roomFilter = q
    ? { name: new RegExp(`\\b${escapeRegex(q)}`, "i") }
    : { tags: tag };

  const wordPrefixRegex = q ? new RegExp(`\\b${escapeRegex(q)}`, "i") : null;
  const keywordPrefixRegex = q ? new RegExp(`^${escapeRegex(q)}`, "i") : null;

  const poiMatchStage = q
    ? { $or: [{ label: wordPrefixRegex }, { keywords: keywordPrefixRegex }] }
    : { tags: tag };

  const [matchingRooms, matchingPois] = await Promise.all([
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
