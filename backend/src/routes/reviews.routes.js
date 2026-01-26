import express from "express";
import { createReview, listReviews, deleteReview } from "../controllers/reviews.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { requireRole } from "../middlewares/requireRole.js";

const router = express.Router();

router.get("/", listReviews); // query doctorId/serviceId
router.post("/", requireAuth, requireRole("patient"), createReview); // chỉ khi appointment completed
router.delete("/:id", requireAuth, requireRole("admin"), deleteReview);

export default router;
