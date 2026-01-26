import { Router } from "express";
import { auth, rbac } from "../middlewares/auth.js";
import {
    createPayment,
    listMyPayments,
    listPendingPayments,
    approvePayment,
    listPaymentHistory,
    rejectPayment,
} from "../controllers/payments.controller.js";

const r = Router();

r.post("/", auth, rbac(["PATIENT"]), createPayment);
r.get("/my", auth, rbac(["PATIENT"]), listMyPayments);
r.get("/pending", auth, rbac(["ADMIN"]), listPendingPayments);
r.post("/:id/approve", auth, rbac(["ADMIN"]), approvePayment);
r.get("/history", auth, rbac(["ADMIN"]), listPaymentHistory);
r.post("/:id/reject", auth, rbac(["ADMIN"]), rejectPayment);

export default r;