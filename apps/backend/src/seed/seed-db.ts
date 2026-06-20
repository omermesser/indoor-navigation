import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { BuildingModel } from "../models/building-floor.js";
import { FloorModel } from "../models/building-floor.js";
import { NodeModel, PoiModel, PortalModel } from "../models/node.js";
import { EdgeModel, WallModel, RoomModel } from "../models/map-entities.js";
import { UserModel } from "../models/user.js";
import { distanceBetween } from "../lib/geometry.js";
import { DEFAULT_TRANSITION_METERS } from "@indoor/map-types";
import {
  seededBuildings,
  seededDevUser,
  seededEdges,
  seededFloors,
  seededNodes,
  seededPois,
  seededPortals,
  seededRooms,
  seededWalls,
} from "./tiny-seed.js";

// Edges are seeded without distances/floorIds; derive them from the two endpoints,
// mirroring the editor (editor.handlers.ts). Same-floor edges measure pixel distance;
// cross-floor portal edges use a transition cost and carry both floors in floorIds.
function edgesWithComputedDistances(): any[] {
  const positionByNodeId = new Map<string, { x: number; y: number }>(
    seededNodes.map((node) => [node.id, node.position]),
  );
  const floorIdByNodeId = new Map<string, string>(
    seededNodes.map((node) => [node.id, node.floorId]),
  );
  const metersPerPixelByFloorId = new Map<string, number>(
    seededFloors.map((floor) => [floor.id, floor.metersPerPixel]),
  );

  return seededEdges.map((edge) => {
    const fromFloorId = floorIdByNodeId.get(edge.fromNodeId);
    const toFloorId = floorIdByNodeId.get(edge.toNodeId);
    const floorId = edge.floorId ?? fromFloorId;
    const floorIds = [
      ...new Set([fromFloorId, toFloorId].filter(Boolean) as string[]),
    ];
    const isCrossFloor =
      !!fromFloorId && !!toFloorId && fromFloorId !== toFloorId;

    let distanceMeters = 0;
    if (isCrossFloor) {
      distanceMeters = DEFAULT_TRANSITION_METERS;
    } else {
      const from = positionByNodeId.get(edge.fromNodeId);
      const to = positionByNodeId.get(edge.toNodeId);
      const metersPerPixel = metersPerPixelByFloorId.get(floorId) ?? 1;
      distanceMeters = from && to ? distanceBetween(from, to) * metersPerPixel : 0;
    }

    return { ...edge, floorId, floorIds, distanceMeters };
  });
}

async function ensureIndexes(): Promise<void> {
  await Promise.all([
    BuildingModel.syncIndexes(),
    FloorModel.syncIndexes(),
    NodeModel.syncIndexes(),
    EdgeModel.syncIndexes(),
    WallModel.syncIndexes(),
    RoomModel.syncIndexes(),
    PoiModel.syncIndexes(),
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

// The dev user owns the seeded building. User _id is a UUID string (not an
// ObjectId), so it's upserted directly rather than via upsertMany. The password
// hash is recomputed each seed so the documented dev credentials always work.
async function upsertDevUser(): Promise<void> {
  const passwordHash = await bcrypt.hash(seededDevUser.password, 10);
  await UserModel.findOneAndUpdate(
    { _id: seededDevUser.id },
    {
      email: seededDevUser.email,
      fullName: seededDevUser.fullName,
      passwordHash,
    },
    { upsert: true, setDefaultsOnInsert: true },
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
    PortalModel.deleteMany({ nodeId: { $in: nodeIds } }),
  ]);
}

export async function seedTinyMapData(): Promise<void> {
  await ensureIndexes();

  await upsertDevUser();
  await upsertMany(BuildingModel, seededBuildings);
  await upsertMany(FloorModel, seededFloors);
  await clearFloorScopedCollections();
  await upsertMany(NodeModel, seededNodes);
  await upsertMany(EdgeModel, edgesWithComputedDistances());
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
