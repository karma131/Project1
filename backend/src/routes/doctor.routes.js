import express from "express";
import {
  getDoctors,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getDoctorById,
} from "../controllers/doctor.controller.js";
import { auth, rbac } from "../middlewares/auth.js";

const router = express.Router();

// Tất cả routes bác sĩ yêu cầu ADMIN
// router.use(auth, rbac(["ADMIN"]));

router.get("/", getDoctors);
router.post("/", createDoctor);
router.put("/:id", updateDoctor);
router.delete("/:id", deleteDoctor);
router.get("/:id", auth, rbac(['ADMIN', 'DOCTOR', 'PATIENT']),getDoctorById);

export default router;
