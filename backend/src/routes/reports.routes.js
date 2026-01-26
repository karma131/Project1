import express from "express";
import {
    overview,
    appointmentStats,
    revenueStats,
    doctorPerformance
} from "../controllers/reports.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { requireRole } from "../middlewares/requireRole.js";

const router = express.Router();

router.get("/overview", requireAuth, requireRole("admin"), overview);
router.get("/appointments", requireAuth, requireRole("admin"), appointmentStats); // by day/week/month
router.get("/revenue", requireAuth, requireRole("admin"), revenueStats);
router.get("/doctors/performance", requireAuth, requireRole("admin"), doctorPerformance);

export default router;
