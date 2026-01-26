import express from "express";
import { auth, rbac } from "../middlewares/auth.js";
import { suggestDoctorAI } from "../controllers/patientChat.controller.js";

const router = express.Router();

router.post("/suggest-doctor", auth, rbac(["PATIENT"]), suggestDoctorAI);

export default router;
