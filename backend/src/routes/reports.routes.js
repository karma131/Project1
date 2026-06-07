import express from "express";
import {
    overview,
    appointmentStats,
    revenueStats,
    doctorPerformance
} from "../controllers/reports.controller.js";
import { auth } from "../middlewares/auth.js";
import { requireRole } from "../middlewares/requireRole.js";

const router = express.Router();

router.get("/overview", auth, requireRole("admin"), overview);
router.get("/appointments", auth, requireRole("admin"), appointmentStats); // by day/week/month
router.get("/revenue", auth, requireRole("admin"), revenueStats);
router.get("/doctors/performance", auth, requireRole("admin"), doctorPerformance);

export default router;
