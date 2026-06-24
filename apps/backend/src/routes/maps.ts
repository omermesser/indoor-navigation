import { Router } from "express";
import * as handlers from "../handlers/maps.handlers.js";
import { requireAuth } from "../middleware/require-auth.js";
import { ownerOfBuilding, ownerOfFloor } from "../middleware/require-ownership.js";

const router = Router();

// --- Reads: public (mobile navigation depends on these) ---
router.get("/buildings", handlers.getBuildings);
// Literal/auth'd `/buildings/*` routes are registered before the `:buildingId`
// lookup so they aren't captured as a building id.
router.get("/buildings/mine", requireAuth, handlers.getMyBuildings);
router.get(
  "/buildings/mine/previews",
  requireAuth,
  handlers.getMyBuildingPreviews,
);
router.get("/buildings/by-code/:code", handlers.getBuildingByCode);
router.get("/buildings/:buildingId", handlers.getBuildingById);
router.get("/buildings/:buildingId/floors", handlers.getFloorsByBuilding);
router.get("/floors/:floorId/map", handlers.getFloorMap);
router.get("/search", handlers.searchPlaces);

// --- Building CRUD: auth required; mutations restricted to the owner ---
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
