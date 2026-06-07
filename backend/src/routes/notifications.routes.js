import express from "express";
import { listMyNotifications, markRead, markAllRead } from "../controllers/notifications.controller.js";
import { auth } from "../middlewares/auth.js";

const router = express.Router();

router.get("/me", auth, listMyNotifications);
router.patch("/me/read-all", auth, markAllRead);
router.patch("/:id/read", auth, markRead);

export default router;
