import express from "express";
import {
    getMedicalRecordInvoice,
    getMyInvoices,
    createPaymentForMedicalRecord,
    adminListPayments,
    adminApprovePayment,
    adminRejectPayment,
    adminListInvoices,
} from "../controllers/billing.controller.js";
import { auth, rbac } from "../middlewares/auth.js";

const router = express.Router();

// Patient: hóa đơn của tôi
router.get("/my-invoices", auth, rbac(["PATIENT"]), getMyInvoices);

// Invoice theo medicalRecordId (PATIENT/DOCTOR/ADMIN đều có thể xem nếu đúng quyền)
router.get("/medical-record/:id", auth, rbac(["PATIENT", "DOCTOR", "ADMIN"]), getMedicalRecordInvoice);

// Patient tạo payment (pending)
router.post("/payments", auth, rbac(["PATIENT"]), createPaymentForMedicalRecord);

// Admin duyệt payment
router.get("/admin/payments", auth, rbac(["ADMIN"]), adminListPayments);
router.patch("/admin/payments/:id/approve", auth, rbac(["ADMIN"]), adminApprovePayment);
router.patch("/admin/payments/:id/reject", auth, rbac(["ADMIN"]), adminRejectPayment);
router.get("/admin/invoices", auth, rbac(["ADMIN"]), adminListInvoices);

export default router;
