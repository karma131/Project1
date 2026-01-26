import express from "express";
import { listMyNotifications, markRead, markAllRead } from "../controllers/notifications.controller.js";
import { requireAuth } from "../middlewares/auth.js";

const router = express.Router();

router.get("/me", requireAuth, listMyNotifications);
router.patch("/:id/read", requireAuth, markRead);
router.patch("/me/read-all", requireAuth, markAllRead);

export default router;
