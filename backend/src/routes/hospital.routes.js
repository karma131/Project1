import express from "express";
import {
  assignAdmissionBed,
  createAdmission,
  createBed,
  createDepartment,
  createRoom,
  createWard,
  dischargeAdmission,
  listAdmissions,
  listBeds,
  listDepartments,
  updateBed,
  updateDepartment,
} from "../controllers/hospital.controller.js";
import { auth, rbac } from "../middlewares/auth.js";

const router = express.Router();

router.get("/departments", auth, rbac(["ADMIN", "DOCTOR", "STAFF"]), listDepartments);
router.post("/departments", auth, rbac(["ADMIN"]), createDepartment);
router.patch("/departments/:id", auth, rbac(["ADMIN"]), updateDepartment);

router.post("/wards", auth, rbac(["ADMIN", "STAFF"]), createWard);
router.post("/rooms", auth, rbac(["ADMIN", "STAFF"]), createRoom);

router.get("/beds", auth, rbac(["ADMIN", "STAFF", "DOCTOR"]), listBeds);
router.post("/beds", auth, rbac(["ADMIN", "STAFF"]), createBed);
router.patch("/beds/:id", auth, rbac(["ADMIN", "STAFF"]), updateBed);

router.get("/admissions", auth, rbac(["ADMIN", "STAFF", "DOCTOR"]), listAdmissions);
router.post("/admissions", auth, rbac(["ADMIN", "STAFF", "DOCTOR"]), createAdmission);
router.patch("/admissions/:id/assign-bed", auth, rbac(["ADMIN", "STAFF"]), assignAdmissionBed);
router.patch("/admissions/:id/discharge", auth, rbac(["ADMIN", "STAFF", "DOCTOR"]), dischargeAdmission);

export default router;
