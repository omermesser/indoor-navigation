import { Router } from "express";
import * as handlers from "../handlers/editor.handlers.js";

const router = Router();

// --- Nodes CRUD ---
router.post("/floors/:floorId/nodes", handlers.createNode);
router.put("/nodes/:nodeId", handlers.updateNode);
router.delete("/nodes/:nodeId", handlers.deleteNode);

// --- Edges CRUD ---
router.post("/floors/:floorId/edges", handlers.createEdge);
router.put("/edges/:edgeId", handlers.updateEdge);
router.delete("/edges/:edgeId", handlers.deleteEdge);

// --- Walls CRUD ---
router.post("/floors/:floorId/walls", handlers.createWall);
router.put("/walls/:wallId", handlers.updateWall);
router.delete("/walls/:wallId", handlers.deleteWall);

// --- Rooms CRUD ---
router.post("/floors/:floorId/rooms", handlers.createRoom);
router.put("/rooms/:roomId", handlers.updateRoom);
router.delete("/rooms/:roomId", handlers.deleteRoom);

export default router;
