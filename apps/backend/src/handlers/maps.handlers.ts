import type { Request, Response } from "express";
import { notFound } from "../errors.js";
import { BuildingModel, FloorModel } from "../models/building-floor.js";
import { NodeModel, PoiModel, QrModel, PortalModel } from "../models/node.js";
import { EdgeModel, WallModel, RoomModel } from "../models/map-entities.js";
import type {
  BuildingsResponse,
  FloorsResponse,
  FloorMap,
  MapNode,
  SearchResponse,
  SearchResult,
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
        from: "qrAnchors",
        localField: "_id",
        foreignField: "nodeId",
        as: "qrData",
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
                case: { $eq: ["$kind", "qr"] },
                then: { $arrayElemAt: ["$qrData", 0] },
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
        qrData: 0,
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

export const getFloorMap = async (
  req: Request<{ floorId: string }>,
  res: Response<FloorMap>,
) => {
  const { floorId } = req.params;
  const floor = await FloorModel.findOne({ _id: floorId });
  if (!floor) notFound(`Floor not found: ${floorId}`);

  const [nodes, edges, walls, rooms] = await Promise.all([
    getAggregatedNodes(floorId),
    EdgeModel.find({ floorId }),
    WallModel.find({ floorId }),
    RoomModel.find({ floorId }),
  ]);

  const floorDoc = floor!;
  res.json({
    id: floorDoc.id,
    buildingId: floorDoc.buildingId,
    floorId: floorDoc.id,
    name: floorDoc.name,
    metersPerPixel: floorDoc.metersPerPixel,
    nodes,
    edges,
    walls,
    rooms,
  });
};

export const searchPlaces = async (
  req: Request<{}, {}, {}, { q?: string }>,
  res: Response<SearchResponse>,
) => {
  const q = ((req.query as { q?: string }).q ?? "").trim();
  if (!q) {
    res.json({ results: [] });
    return;
  }

  const wordPrefixRegex = new RegExp(`\\b${escapeRegex(q)}`, "i");
  const keywordPrefixRegex = new RegExp(`^${escapeRegex(q)}`, "i");

  const [matchingRooms, matchingPois] = await Promise.all([
    RoomModel.find({ name: wordPrefixRegex }),
    PoiModel.aggregate<{ id: string; label: string; floorId: string; nodeIdStr?: string }>([
      { $match: { $or: [{ label: wordPrefixRegex }, { keywords: keywordPrefixRegex }] } },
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

  const floors = await FloorModel.find({ _id: { $in: uniqueFloorIds } });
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
    results.push({ id: room.id, kind: "room", name: room.name, buildingName: building.name, floorName: floor.name, floorId: room.floorId });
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
    results.push({ id: poi.id, kind: "poi", name: poi.label, buildingName: building.name, floorName: floor.name, floorId: poi.floorId, nodeId: poi.nodeIdStr });
  }

  res.json({ results });
};
