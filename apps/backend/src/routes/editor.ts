import { Router } from "express";
import * as handlers from "../handlers/editor.handlers.js";
import { requireAuth } from "../middleware/require-auth.js";
import {
  ownerOfFloor,
  ownerOfNode,
  ownerOfEdge,
  ownerOfWall,
  ownerOfRoom,
} from "../middleware/require-ownership.js";

const router = Router();

// Every route here mutates map data, so all require auth and are restricted to
// the owner of the building the target floor/entity belongs to. Creates anchor
// on `:floorId` (→ ownerOfFloor); updates/deletes anchor on the entity id.

// --- Nodes CRUD ---
router.post("/floors/:floorId/nodes", requireAuth, ownerOfFloor, handlers.createNode);
router.put("/nodes/:nodeId", requireAuth, ownerOfNode, handlers.updateNode);
router.delete("/nodes/:nodeId", requireAuth, ownerOfNode, handlers.deleteNode);

// --- Edges CRUD ---
router.post("/floors/:floorId/edges", requireAuth, ownerOfFloor, handlers.createEdge);
router.put("/edges/:edgeId", requireAuth, ownerOfEdge, handlers.updateEdge);
router.delete("/edges/:edgeId", requireAuth, ownerOfEdge, handlers.deleteEdge);

// --- Walls CRUD ---
router.post("/floors/:floorId/walls", requireAuth, ownerOfFloor, handlers.createWall);
router.put("/walls/:wallId", requireAuth, ownerOfWall, handlers.updateWall);
router.delete("/walls/:wallId", requireAuth, ownerOfWall, handlers.deleteWall);

// --- Rooms CRUD ---
router.post("/floors/:floorId/rooms", requireAuth, ownerOfFloor, handlers.createRoom);
router.put("/rooms/:roomId", requireAuth, ownerOfRoom, handlers.updateRoom);
router.delete("/rooms/:roomId", requireAuth, ownerOfRoom, handlers.deleteRoom);

export default router;
