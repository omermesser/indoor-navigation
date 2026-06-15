import { Router } from "express";
import * as handlers from "../handlers/maps.handlers.js";

const router = Router();

router.get("/buildings", handlers.getBuildings);
router.get("/buildings/:buildingId/floors", handlers.getFloorsByBuilding);
router.get("/floors/:floorId/map", handlers.getFloorMap);
router.get("/search", handlers.searchPlaces);

export default router;
