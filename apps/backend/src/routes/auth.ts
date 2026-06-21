import { Router } from "express";
import * as handlers from "../handlers/auth.handlers.js";
import { requireAuth } from "../middleware/require-auth.js";

const router = Router();

router.post("/register", handlers.register);
router.post("/login",    handlers.login);
router.post("/logout",   handlers.logout);
router.put("/password",  handlers.changePassword);
router.get("/me", requireAuth, handlers.me);

export default router;
