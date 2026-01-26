import express from "express";
import {
    createRecord,
    listRecords,
    getRecord,
    updateRecord,
    addPrescription,
    addTestOrder,
    finalizeRecord
} from "../controllers/records.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { requireRole } from "../middlewares/requireRole.js";

const router = express.Router();

router.post("/", requireAuth, requireRole("doctor"), createRecord); // gắn với appointmentId
router.get("/", requireAuth, listRecords); // doctor/admin/patient (lọc theo quyền)
router.get("/:id", requireAuth, getRecord);

router.patch("/:id", requireAuth, requireRole("doctor"), updateRecord);

router.post("/:id/prescriptions", requireAuth, requireRole("doctor"), addPrescription);
router.post("/:id/test-orders", requireAuth, requireRole("doctor"), addTestOrder);

router.patch("/:id/finalize", requireAuth, requireRole("doctor"), finalizeRecord);

export default router;
