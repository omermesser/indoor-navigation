import type { Request, Response, NextFunction, RequestHandler } from "express";
import { forbidden, notFound } from "../errors.js";
import { BuildingModel, FloorModel } from "../models/building-floor.js";
import { NodeModel } from "../models/node.js";
import { EdgeModel, WallModel, RoomModel } from "../models/map-entities.js";

type BuildingIdResolver = (req: Request) => Promise<string | null>;

// Route params are typed `string | string[]`; a single path segment is always a
// string, so normalize to the scalar (or undefined).
function param(req: Request, key: string): string | undefined {
  const value = req.params[key];
  return Array.isArray(value) ? value[0] : value;
}

// Walk a floor up to its owning building. Returns null if the floor is gone.
async function buildingIdOfFloor(
  floorId: string | undefined,
): Promise<string | null> {
  if (!floorId) return null;
  const floor = await FloorModel.findById(floorId);
  return floor?.buildingId ?? null;
}

/**
 * Guards a write route: resolves the target building from the request, 404s if
 * it no longer exists, and 403s unless the authenticated user owns it. Every
 * map entity is floor-scoped and every floor is building-scoped, so authorizing
 * against `building.ownerId` covers the whole hierarchy.
 *
 * Must run AFTER `requireAuth` (which populates `req.user`).
 */
export const requireOwner =
  (resolveBuildingId: BuildingIdResolver): RequestHandler =>
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const buildingId = await resolveBuildingId(req);
    if (!buildingId) notFound("Resource not found");

    const building = await BuildingModel.findById(buildingId);
    if (!building) notFound("Building not found");

    if (building!.ownerId !== req.user!.id) {
      forbidden("You don't have permission to edit this map.");
    }

    next();
  };

// --- Per-anchor guards (each resolves the route param up to a buildingId) ---

export const ownerOfBuilding = requireOwner(
  async (req) => param(req, "buildingId") ?? null,
);

export const ownerOfFloor = requireOwner((req) =>
  buildingIdOfFloor(param(req, "floorId")),
);

export const ownerOfNode = requireOwner(async (req) => {
  const node = await NodeModel.findById(param(req, "nodeId"));
  return buildingIdOfFloor(node?.floorId);
});

export const ownerOfEdge = requireOwner(async (req) => {
  const edge = await EdgeModel.findById(param(req, "edgeId"));
  return buildingIdOfFloor(edge?.floorId);
});

export const ownerOfWall = requireOwner(async (req) => {
  const wall = await WallModel.findById(param(req, "wallId"));
  return buildingIdOfFloor(wall?.floorId);
});

export const ownerOfRoom = requireOwner(async (req) => {
  const room = await RoomModel.findById(param(req, "roomId"));
  return buildingIdOfFloor(room?.floorId);
});
