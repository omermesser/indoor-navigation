import type { Request, Response } from "express";
import { z } from "zod";
import { badRequest, notFound } from "../errors.js";
import { NodeModel, PoiModel, PortalModel } from "../models/node.js";
import { EdgeModel, RoomModel, WallModel } from "../models/map-entities.js";
import { FloorModel } from "../models/building-floor.js";
import { distanceBetween } from "../lib/geometry.js";
import {
  MapEdgeSchema,
  RoomSchema,
  WallSchema,
  PointNodeSchema,
  PoiNodeSchema,
  PortalNodeSchema,
  type MapNode,
  Room,
  Wall,
  MapEdge,
  PoiNodeDataSchema,
  PortalNodeDataSchema,
  DEFAULT_TRANSITION_METERS,
} from "@indoor/map-types";

// --- Localized Schemas for Validation ---

const CreateMapNodeSchema = z.discriminatedUnion("kind", [
  PointNodeSchema.omit({ id: true, floorId: true }),
  PoiNodeSchema.omit({ id: true, floorId: true }),
  PortalNodeSchema.omit({ id: true, floorId: true }),
]);
// floorIds + distanceMeters are derived server-side from the two endpoint nodes.
const CreateEdgeSchema = MapEdgeSchema.omit({
  id: true,
  distanceMeters: true,
  floorIds: true,
  floorId: true,
});
const CreateWallSchema = WallSchema.omit({ id: true, floorId: true });
const CreateRoomSchema = RoomSchema.omit({ id: true, floorId: true });

const UpdateMapNodeSchema = z.union([
  PointNodeSchema.omit({ id: true, floorId: true }).partial(),
  PoiNodeSchema.omit({ id: true, floorId: true }).partial().extend({
    data: PoiNodeDataSchema.partial().optional(),
  }),
  PortalNodeSchema.omit({ id: true, floorId: true }).partial().extend({
    data: PortalNodeDataSchema.partial().optional(),
  }),
]);
const UpdateEdgeSchema = MapEdgeSchema.omit({
  id: true,
  fromNodeId: true,
  toNodeId: true,
  distanceMeters: true,
  floorId: true,
}).partial();
const UpdateWallSchema = WallSchema.partial();
const UpdateRoomSchema = RoomSchema.partial();

// --- Helper for Node Data persistence ---

async function syncNodeData<K extends Exclude<MapNode["kind"], "point">>(
  kind: K,
  nodeId: string,
  data?: Partial<Extract<MapNode, { kind: K }>["data"]>,
) {
  if (data) {
    const query = { nodeId };
    const update = { ...data, nodeId };
    const opts = { upsert: true, returnDocument: "after" as const };

    switch (kind) {
      case "poi":
        return await PoiModel.findOneAndUpdate(query, update, opts);
      case "portal":
        return await PortalModel.findOneAndUpdate(query, update, opts);
    }
  }

  switch (kind) {
    case "poi":
      return await PoiModel.findOne({ nodeId });
    case "portal":
      return await PortalModel.findOne({ nodeId });
  }
}

async function deleteNodeData(nodeId: string) {
  await Promise.all([
    PoiModel.deleteOne({ nodeId }),
    PortalModel.deleteOne({ nodeId }),
  ]);
}

// --- Nodes CRUD ---

export const createNode = async (
  req: Request<{ floorId: string }>,
  res: Response<MapNode>,
) => {
  const result = CreateMapNodeSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid node data: ${result.error.message}`);
  }

  const nodeInput = result.data;
  const nodeDoc = new NodeModel({
    floorId: req.params.floorId,
    position: nodeInput.position,
    kind: nodeInput.kind,
    hasQr: nodeInput.hasQr ?? false,
  });
  await nodeDoc.save();

  let finalData: unknown = undefined;
  if (nodeInput.kind !== "point" && nodeInput.data) {
    const savedDataDoc = await syncNodeData(
      nodeInput.kind,
      nodeDoc.id,
      nodeInput.data,
    );
    if (savedDataDoc) finalData = savedDataDoc.toJSON();
  }

  const savedNode = {
    ...nodeDoc.toJSON(),
    ...(finalData ? { data: finalData } : {}),
  } as MapNode;

  res.status(201).json(savedNode);
};

export const updateNode = async (
  req: Request<{ nodeId: string }>,
  res: Response<MapNode>,
) => {
  const result = UpdateMapNodeSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid node data: ${result.error.message}`);
  }

  const nodeData = result.data;

  const node = await NodeModel.findOneAndUpdate(
    { _id: req.params.nodeId },
    {
      ...(nodeData.position ? { position: nodeData.position } : {}),
      ...(nodeData.kind ? { kind: nodeData.kind } : {}),
      ...(nodeData.hasQr !== undefined ? { hasQr: nodeData.hasQr } : {}),
    },
    { returnDocument: "after" },
  );

  if (!node) notFound("Node not found");

  let finalData: unknown = undefined;
  if (nodeData.kind && nodeData.kind !== "point") {
    const savedDataDoc = await syncNodeData(
      nodeData.kind,
      node.id,
      nodeData.data,
    );
    if (savedDataDoc) finalData = savedDataDoc.toJSON();
  } else if (!nodeData.kind && node.kind !== "point") {
    // If we only updated position (no kind provided), use existing node kind
    const savedDataDoc = await syncNodeData(
      node.kind as Exclude<MapNode["kind"], "point">,
      node.id,
      nodeData.data as
        | Partial<Extract<MapNode, { kind: typeof node.kind }>["data"]>
        | undefined,
    );
    if (savedDataDoc) finalData = savedDataDoc.toJSON();
  }

  const savedNode = {
    ...node.toJSON(),
    ...(finalData ? { data: finalData } : {}),
  } as MapNode;

  // If position changed, update connected edges
  if (nodeData.position) {
    const floor = await FloorModel.findById(node.floorId);
    if (floor) {
      const connectedEdges = await EdgeModel.find({
        $or: [{ fromNodeId: node.id }, { toNodeId: node.id }],
      });

      for (const edge of connectedEdges) {
        const otherNodeId =
          edge.fromNodeId === node.id ? edge.toNodeId : edge.fromNodeId;
        const otherNode = await NodeModel.findById(otherNodeId);
        // Skip cross-floor (portal) edges: their endpoints live in different
        // coordinate spaces, so pixel distance does not apply — keep the
        // transition cost untouched.
        if (otherNode && otherNode.floorId === node.floorId) {
          edge.distanceMeters =
            distanceBetween(node.position, otherNode.position) *
            floor.metersPerPixel;
          await edge.save();
        }
      }
    }
  }

  res.json(savedNode);
};

export const deleteNode = async (
  req: Request<{ nodeId: string }>,
  res: Response<void>,
) => {
  const { nodeId } = req.params;
  const node = await NodeModel.findOneAndDelete({ _id: nodeId });
  if (!node) notFound("Node not found");

  await deleteNodeData(nodeId);

  // Clean up connected edges
  await EdgeModel.deleteMany({
    $or: [{ fromNodeId: nodeId }, { toNodeId: nodeId }],
  });

  res.status(204).end();
};

// --- Edges CRUD ---

export const createEdge = async (
  req: Request<{ floorId: string }>,
  res: Response<MapEdge>,
) => {
  const result = CreateEdgeSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid edge data: ${result.error.message}`);
  }

  const edgeInput = result.data;
  const [fromNode, toNode, floor] = await Promise.all([
    NodeModel.findById(edgeInput.fromNodeId),
    NodeModel.findById(edgeInput.toNodeId),
    FloorModel.findById(req.params.floorId),
  ]);

  if (!fromNode || !toNode) {
    badRequest("Nodes not found");
  }
  if (!floor) {
    badRequest("Floor not found");
  }

  const floorIds = [...new Set([fromNode!.floorId, toNode!.floorId])];

  // Both endpoints must live in the same building as the route's floor — stops
  // an owner from wiring an edge into someone else's map via foreign node ids.
  const floorsInBuilding = await FloorModel.countDocuments({
    _id: { $in: floorIds },
    buildingId: floor!.buildingId,
  });
  if (floorsInBuilding !== floorIds.length) {
    badRequest("Nodes must belong to this building");
  }

  const isCrossFloor = fromNode!.floorId !== toNode!.floorId;
  // Cross-floor (portal) edges connect different coordinate spaces, so pixel
  // distance is meaningless — use a transition cost. Same-floor uses real distance.
  const distanceMeters = isCrossFloor
    ? DEFAULT_TRANSITION_METERS
    : distanceBetween(fromNode!.position, toNode!.position) *
      floor!.metersPerPixel;

  const edgeDoc = new EdgeModel({
    ...edgeInput,
    floorId: req.params.floorId,
    floorIds,
    distanceMeters,
  });

  await edgeDoc.save();
  res.status(201).json(edgeDoc);
};

export const updateEdge = async (
  req: Request<{ edgeId: string }>,
  res: Response<MapEdge>,
) => {
  const result = UpdateEdgeSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid edge data: ${result.error.message}`);
  }

  const edge = await EdgeModel.findOneAndUpdate(
    { _id: req.params.edgeId },
    result.data,
    { returnDocument: "after" },
  );
  if (!edge) notFound("Edge not found");
  res.json(edge);
};

export const deleteEdge = async (
  req: Request<{ edgeId: string }>,
  res: Response<void>,
) => {
  const { edgeId } = req.params;
  const edge = await EdgeModel.findOneAndDelete({ _id: edgeId });
  if (!edge) notFound("Edge not found");
  res.status(204).end();
};

// --- Walls CRUD ---

export const createWall = async (
  req: Request<{ floorId: string }>,
  res: Response<Wall>,
) => {
  const result = CreateWallSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid wall data: ${result.error.message}`);
  }

  const wallDoc = new WallModel({
    ...result.data,
    floorId: req.params.floorId,
  });
  await wallDoc.save();
  res.status(201).json(wallDoc);
};

export const updateWall = async (
  req: Request<{ wallId: string }>,
  res: Response<Wall>,
) => {
  const result = UpdateWallSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid wall data: ${result.error.message}`);
  }

  const wall = await WallModel.findOneAndUpdate(
    { _id: req.params.wallId },
    result.data,
    { returnDocument: "after" },
  );
  if (!wall) notFound("Wall not found");
  res.json(wall);
};

export const deleteWall = async (
  req: Request<{ wallId: string }>,
  res: Response<void>,
) => {
  const { wallId } = req.params;
  const wall = await WallModel.findOneAndDelete({ _id: wallId });
  if (!wall) notFound("Wall not found");
  res.status(204).end();
};

// --- Rooms CRUD ---

export const createRoom = async (
  req: Request<{ floorId: string }>,
  res: Response<Room>,
) => {
  const result = CreateRoomSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid room data: ${result.error.message}`);
  }

  const roomDoc = new RoomModel({
    ...result.data,
    floorId: req.params.floorId,
  });
  await roomDoc.save();
  res.status(201).json(roomDoc);
};

export const updateRoom = async (
  req: Request<{ roomId: string }>,
  res: Response<Room>,
) => {
  const result = UpdateRoomSchema.safeParse(req.body);
  if (!result.success) {
    badRequest(`Invalid room data: ${result.error.message}`);
  }

  const room = await RoomModel.findOneAndUpdate(
    { _id: req.params.roomId },
    result.data,
    { returnDocument: "after" },
  );
  if (!room) notFound("Room not found");
  res.json(room);
};

export const deleteRoom = async (
  req: Request<{ roomId: string }>,
  res: Response<void>,
) => {
  const { roomId } = req.params;
  const room = await RoomModel.findOneAndDelete({ _id: roomId });
  if (!room) notFound("Room not found");
  res.status(204).end();
};
