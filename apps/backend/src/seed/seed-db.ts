import mongoose from "mongoose";
import { BuildingModel } from "../models/building-floor.js";
import { FloorModel } from "../models/building-floor.js";
import { NodeModel, PoiModel, QrModel, PortalModel } from "../models/node.js";
import { EdgeModel, WallModel, RoomModel } from "../models/map-entities.js";
import {
  seededBuildings,
  seededEdges,
  seededFloors,
  seededNodes,
  seededPois,
  seededPortals,
  seededRooms,
  seededWalls,
} from "./tiny-seed.js";

async function ensureIndexes(): Promise<void> {
  await Promise.all([
    BuildingModel.syncIndexes(),
    FloorModel.syncIndexes(),
    NodeModel.syncIndexes(),
    EdgeModel.syncIndexes(),
    WallModel.syncIndexes(),
    RoomModel.syncIndexes(),
    PoiModel.syncIndexes(),
    QrModel.syncIndexes(),
    PortalModel.syncIndexes(),
  ]);
}

async function upsertMany(
  model: mongoose.Model<any>,
  items: any[],
): Promise<void> {
  await Promise.all(
    items.map((item) => {
      const { id, ...rest } = item;
      const objectId = new mongoose.Types.ObjectId(id);
      return model.findOneAndUpdate(
        { _id: objectId },
        { ...rest },
        { upsert: true, setDefaultsOnInsert: true },
      );
    }),
  );
}

async function clearFloorScopedCollections(): Promise<void> {
  const floorIds = seededFloors.map((floor) => floor.id);
  if (floorIds.length === 0) {
    return;
  }

  const nodes = await NodeModel.find(
    { floorId: { $in: floorIds } },
    { _id: 1 },
  );
  const nodeIds = nodes.map((n) => n._id.toString());

  await Promise.all([
    NodeModel.deleteMany({ floorId: { $in: floorIds } }),
    EdgeModel.deleteMany({ floorId: { $in: floorIds } }),
    WallModel.deleteMany({ floorId: { $in: floorIds } }),
    RoomModel.deleteMany({ floorId: { $in: floorIds } }),
    PoiModel.deleteMany({ nodeId: { $in: nodeIds } }),
    QrModel.deleteMany({ nodeId: { $in: nodeIds } }),
    PortalModel.deleteMany({ nodeId: { $in: nodeIds } }),
  ]);
}

export async function seedTinyMapData(): Promise<void> {
  await ensureIndexes();

  await upsertMany(BuildingModel, seededBuildings);
  await upsertMany(FloorModel, seededFloors);
  await clearFloorScopedCollections();
  await upsertMany(NodeModel, seededNodes);
  await upsertMany(EdgeModel, seededEdges);
  await upsertMany(WallModel, seededWalls);
  await upsertMany(RoomModel, seededRooms);
  await upsertMany(PoiModel, seededPois);
  await upsertMany(PortalModel, seededPortals);
}

export async function getSeedStats(): Promise<Record<string, number>> {
  const floorIds = seededFloors.map((floor) => floor.id);

  const [buildings, floors, nodes, edges, rooms, walls, pois] =
    await Promise.all([
      BuildingModel.countDocuments({
        _id: { $in: seededBuildings.map((item) => item.id) },
      }),
      FloorModel.countDocuments({ _id: { $in: floorIds } }),
      NodeModel.countDocuments({ floorId: { $in: floorIds } }),
      EdgeModel.countDocuments({ floorId: { $in: floorIds } }),
      RoomModel.countDocuments({ floorId: { $in: floorIds } }),
      WallModel.countDocuments({ floorId: { $in: floorIds } }),
      PoiModel.countDocuments({}),
    ]);

  return { buildings, floors, nodes, edges, rooms, walls, pois };
}
