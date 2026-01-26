import express from "express";
import { auth, rbac } from "../middlewares/auth.js";
import {
    getMe,
    updateMe,
    getMySummary,
    getMyAppointments,
    getMyAppointmentById,
    createAppointment,
    cancelAppointment,
    getDoctors,
    getDoctorById,
    getMyMedicalRecords,
    getMyMedicalRecordById,
    createFeedback,
    getMyFeedback,
} from "../controllers/myPatient.controller.js";

const router = express.Router();

router.use(auth, rbac(["PATIENT"]));

router.get("/me", getMe);
router.put("/me", updateMe);
router.get("/me/summary", getMySummary);

router.get("/appointments", getMyAppointments);
router.get("/appointments/:id", getMyAppointmentById);
router.post("/appointments", createAppointment);
router.patch("/appointments/:id/cancel", cancelAppointment);

router.get("/doctors", getDoctors);
router.get("/doctors/:id", getDoctorById);

router.get("/medical-records", getMyMedicalRecords);
router.get("/medical-records/:id", getMyMedicalRecordById);

router.post("/feedback", createFeedback);
router.get("/feedback", getMyFeedback);

export default router;
