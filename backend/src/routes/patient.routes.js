import express from "express";
import {
  getPatients,
  createPatient,
  updatePatient,
  deletePatient,
  getPatientById,
} from "../controllers/patient.controller.js";
import { auth, rbac } from "../middlewares/auth.js";

const router = express.Router();

// Chỉ ADMIN được quản lý bệnh nhân
// router.use(auth, rbac(["ADMIN"]));

router.get("/", auth, rbac(["ADMIN", "DOCTOR"]), getPatients);
router.post("/", createPatient);
router.put("/:id", auth, rbac(["ADMIN", "DOCTOR"]), updatePatient);
router.delete("/:id", deletePatient);
router.get("/:id", auth, rbac(["ADMIN", "DOCTOR"]), getPatientById)
export default router;
