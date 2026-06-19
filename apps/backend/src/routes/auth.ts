import { Router } from "express";
import * as handlers from "../handlers/auth.handlers.js";

const router = Router();

router.post("/register", handlers.register);
router.post("/login",    handlers.login);

export default router;
