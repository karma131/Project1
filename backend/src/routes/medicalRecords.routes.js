// src/routes/medicalRecords.routes.js
import { Router } from "express";
import {auth, rbac} from "../middlewares/auth.js";

import {
    listMedicalRecords,
    getMedicalRecordDetail,
    getMedicalRecordByAppointment,
    upsertMedicalRecordForAppointment,
    addServiceToMedicalRecord,
    updateMedicalRecordService,
    removeMedicalRecordService,
    listMedicalRecordServices,
} from "../controllers/medicalRecords.controller.js";

const r = Router();

/**
 * Base: /api/medical-records
 * Quyền:
 * - DOCTOR: xem/tạo/sửa bệnh án của chính mình
 * - ADMIN: xem/tạo/sửa tất cả
 * - PATIENT: chỉ cho xem bệnh án của mình
 */

// ====== By appointment ======
r.get("/by-appointment/:appointmentId", auth, rbac(["DOCTOR", "ADMIN", "PATIENT"]), getMedicalRecordByAppointment);

r.put("/by-appointment/:appointmentId", auth, rbac(["DOCTOR", "ADMIN"]), upsertMedicalRecordForAppointment);
// ====== List / Detail ======
r.get("/", auth, rbac(["DOCTOR", "ADMIN", "PATIENT"]), listMedicalRecords);

r.get("/:id", auth, rbac(["DOCTOR", "ADMIN", "PATIENT"]), getMedicalRecordDetail);

r.get("/:id/services", auth, rbac(["DOCTOR", "ADMIN", "PATIENT"]), listMedicalRecordServices);

// ====== Services management ======
r.post("/:id/services", auth, rbac(["DOCTOR", "ADMIN"]), addServiceToMedicalRecord);
r.put("/:id/services/:serviceId", auth, rbac(["DOCTOR", "ADMIN"]), updateMedicalRecordService);
r.delete("/:id/services/:serviceId", auth, rbac(["DOCTOR", "ADMIN"]), removeMedicalRecordService);
export default r;
