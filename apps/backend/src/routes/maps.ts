import { Router } from "express";
import * as handlers from "../handlers/maps.handlers.js";
import { requireAuth } from "../middleware/require-auth.js";
import { ownerOfBuilding, ownerOfFloor } from "../middleware/require-ownership.js";

const router = Router();

// --- Reads: public (mobile navigation depends on these) ---
router.get("/buildings", handlers.getBuildings);
router.get("/buildings/:buildingId/floors", handlers.getFloorsByBuilding);
router.get("/floors/:floorId/map", handlers.getFloorMap);
router.get("/search", handlers.searchPlaces);

// --- Building CRUD: auth required; mutations restricted to the owner ---
// `/buildings/mine` must precede any `/buildings/:buildingId` route below so the
// literal segment isn't captured as a buildingId param.
router.get("/buildings/mine", requireAuth, handlers.getMyBuildings);
router.post("/buildings", requireAuth, handlers.createBuilding);
router.put("/buildings/:buildingId", requireAuth, ownerOfBuilding, handlers.updateBuilding);
router.delete("/buildings/:buildingId", requireAuth, ownerOfBuilding, handlers.deleteBuilding);

// --- Floor CRUD: auth required; restricted to the owner of the parent building ---
router.post(
  "/buildings/:buildingId/floors",
  requireAuth,
  ownerOfBuilding,
  handlers.createFloor,
);
router.put("/floors/:floorId", requireAuth, ownerOfFloor, handlers.updateFloor);
router.delete("/floors/:floorId", requireAuth, ownerOfFloor, handlers.deleteFloor);

export default router;
