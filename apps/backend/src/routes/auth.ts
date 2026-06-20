import { Router } from "express";
import * as handlers from "../handlers/auth.handlers.js";
import { requireAuth } from "../middleware/require-auth.js";

const router = Router();

<<<<<<< HEAD
router.post("/register",  handlers.register);
router.post("/login",     handlers.login);
router.put("/password",   handlers.changePassword);
=======
router.post("/register", handlers.register);
router.post("/login", handlers.login);
router.post("/logout", handlers.logout);
router.put("/password", handlers.changePassword);
router.get("/me", requireAuth, handlers.me);
>>>>>>> 7f1b88024d23c0c1d832ecc7cfc3af957bc5c02c

export default router;
