import express from "express";
import {
    createAppointment,
    listAppointments,
    getAppointment,
    cancelAppointment,
    confirmAppointment,
    completeAppointment,
    rescheduleAppointment,
    createFollowUp,
    upsertMedicalRecordForAppointment,
    listBusySlots,
} from "../controllers/appointments.controller.js";
import { auth, rbac } from "../middlewares/auth.js";

const router = express.Router();

// patient book
router.post("/", auth, rbac(["PATIENT"]), createAppointment);

// list for dashboards
router.get("/", auth, rbac(["ADMIN", "DOCTOR"]), listAppointments);
router.get("/busy-slots", auth, rbac(["ADMIN", "DOCTOR", "PATIENT"]), listBusySlots);
// detail
router.get("/:id", auth, rbac(["ADMIN", "DOCTOR"]), getAppointment);

// actions
router.patch("/:id/cancel", auth, rbac(["DOCTOR", "ADMIN", "PATIENT"]), cancelAppointment);
router.patch("/:id/confirm", auth, rbac(["DOCTOR", "ADMIN"]), confirmAppointment);
router.patch("/:id/complete", auth, rbac(["DOCTOR", "ADMIN"]), completeAppointment);

// reschedule
router.post("/:id/reschedule", auth, rbac(["DOCTOR", "ADMIN", "PATIENT"]), rescheduleAppointment);
router.post("/follow-up", auth, rbac(["DOCTOR", "ADMIN", "PATIENT"]), createFollowUp);
router.put("/:id/medical-record", auth, rbac(["ADMIN", "DOCTOR"]), upsertMedicalRecordForAppointment);
export default router;