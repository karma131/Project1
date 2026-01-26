import { Router } from "express";
import { auth, rbac } from "../middlewares/auth.js";
import {
    listFeedbacks,
    getFeedbackDetail,
    createFeedback,
    getAppointmentFeedback,
} from "../controllers/feedback.controller.js";

const r = Router();

// List feedback: admin/doctor xem được; patient cũng xem được (tuỳ bạn)
r.get("/feedbacks", auth, rbac(["ADMIN", "DOCTOR", "PATIENT"]), listFeedbacks);

// Detail
r.get("/feedbacks/:id", auth, rbac(["ADMIN", "DOCTOR", "PATIENT"]), getFeedbackDetail);

// Create feedback: chỉ patient tạo (đánh giá sau khám)
r.post("/feedbacks", auth, rbac(["PATIENT"]), createFeedback);

// Optional: lấy feedback của 1 appointment
r.get("/appointments/:id/feedback", auth, rbac(["ADMIN", "DOCTOR", "PATIENT"]), getAppointmentFeedback);

export default r;
