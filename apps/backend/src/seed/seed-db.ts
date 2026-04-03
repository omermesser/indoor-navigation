import type { Db, IndexSpecification } from "mongodb";

import { getDb } from "../lib/mongodb.js";
import {
  seededBuildings,
  seededEdges,
  seededFloors,
  seededNodes,
  seededPois,
  seededRooms,
  seededWalls,
} from "./tiny-seed.js";

type SeedEntity = { id: string };

async function ensureIndexes(db: Db): Promise<void> {
  const indexSpecs: Array<{
    collection: string;
    index: IndexSpecification;
    options?: { unique?: boolean };
  }> = [
    { collection: "buildings", index: { id: 1 }, options: { unique: true } },
    { collection: "floors", index: { id: 1 }, options: { unique: true } },
    { collection: "floors", index: { buildingId: 1 } },
    { collection: "nodes", index: { id: 1 }, options: { unique: true } },
    { collection: "nodes", index: { floorId: 1 } },
    { collection: "edges", index: { id: 1 }, options: { unique: true } },
    { collection: "edges", index: { floorId: 1 } },
    { collection: "walls", index: { floorId: 1 } },
    { collection: "rooms", index: { floorId: 1 } },
    { collection: "pois", index: { id: 1 }, options: { unique: true } },
    { collection: "pois", index: { floorId: 1 } },
    { collection: "qrAnchors", index: { floorId: 1 } },
  ];

  await Promise.all(
    indexSpecs.map(({ collection, index, options }) =>
      db.collection(collection).createIndex(index, options),
    ),
  );
}

async function upsertMany<T extends SeedEntity>(
  db: Db,
  collectionName: string,
  items: T[],
): Promise<void> {
  const collection = db.collection(collectionName);
  await Promise.all(
    items.map((item) =>
      collection.updateOne({ id: item.id }, { $set: item }, { upsert: true }),
    ),
  );
}

async function deleteAnchorsForSeededFloor(db: Db): Promise<void> {
  const floorIds = seededFloors.map((floor) => floor.id);
  if (floorIds.length === 0) {
    return;
  }

  await db.collection("qrAnchors").deleteMany({ floorId: { $in: floorIds } });
}

async function clearFloorScopedCollections(db: Db): Promise<void> {
  const floorIds = seededFloors.map((floor) => floor.id);
  if (floorIds.length === 0) {
    return;
  }

  await Promise.all([
    db.collection("nodes").deleteMany({ floorId: { $in: floorIds } }),
    db.collection("edges").deleteMany({ floorId: { $in: floorIds } }),
    db.collection("walls").deleteMany({ floorId: { $in: floorIds } }),
    db.collection("rooms").deleteMany({ floorId: { $in: floorIds } }),
    db.collection("pois").deleteMany({ floorId: { $in: floorIds } }),
    db.collection("qrAnchors").deleteMany({ floorId: { $in: floorIds } }),
  ]);
}

export async function seedTinyMapData(): Promise<void> {
  const db = await getDb();
  await ensureIndexes(db);

  await upsertMany(db, "buildings", seededBuildings);
  await upsertMany(db, "floors", seededFloors);
  await clearFloorScopedCollections(db);
  await upsertMany(db, "nodes", seededNodes);
  await upsertMany(db, "edges", seededEdges);
  await upsertMany(db, "walls", seededWalls);
  await upsertMany(db, "rooms", seededRooms);
  await upsertMany(db, "pois", seededPois);

  // This vertical slice intentionally excludes QR anchors.
  await deleteAnchorsForSeededFloor(db);
}

export async function getSeedStats(): Promise<{
  buildings: number;
  floors: number;
  nodes: number;
  edges: number;
  rooms: number;
  walls: number;
  pois: number;
  anchors: number;
}> {
  const db = await getDb();
  const floorIds = seededFloors.map((floor) => floor.id);

  const [buildings, floors, nodes, edges, rooms, walls, pois, anchors] =
    await Promise.all([
      db.collection("buildings").countDocuments({
        id: { $in: seededBuildings.map((item) => item.id) },
      }),
      db.collection("floors").countDocuments({ id: { $in: floorIds } }),
      db.collection("nodes").countDocuments({ floorId: { $in: floorIds } }),
      db.collection("edges").countDocuments({ floorId: { $in: floorIds } }),
      db.collection("rooms").countDocuments({ floorId: { $in: floorIds } }),
      db.collection("walls").countDocuments({ floorId: { $in: floorIds } }),
      db.collection("pois").countDocuments({ floorId: { $in: floorIds } }),
      db.collection("qrAnchors").countDocuments({ floorId: { $in: floorIds } }),
    ]);

  return { buildings, floors, nodes, edges, rooms, walls, pois, anchors };
}
