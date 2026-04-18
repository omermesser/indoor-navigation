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
} from "@indoor/map-types";

// --- Helpers ---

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
