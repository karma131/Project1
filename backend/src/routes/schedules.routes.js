import express from "express";
import {
    upsertDoctorSchedule,
    listDoctorSlots,
    generateSlots,
    closeSlot,
    openSlot
} from "../controllers/schedules.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { requireRole } from "../middlewares/requireRole.js";

const router = express.Router();

// doctor/admin set schedule template or specific date ranges
router.post("/doctors/:doctorId", requireAuth, requireRole("doctor", "admin"), upsertDoctorSchedule);
router.post("/doctors/:doctorId/generate-slots", requireAuth, requireRole("doctor", "admin"), generateSlots);

// patient browse slots available
router.get("/doctors/:doctorId/slots", listDoctorSlots); 
// query: from, to, serviceId, status=available

router.patch("/slots/:slotId/close", requireAuth, requireRole("doctor", "admin"), closeSlot);
router.patch("/slots/:slotId/open", requireAuth, requireRole("doctor", "admin"), openSlot);

export default router;
