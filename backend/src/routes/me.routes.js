import express from "express";
import { getMe, updateMyAvatar } from "../controllers/me.controller.js";
import { auth } from "../middlewares/auth.js";

const router = express.Router();

router.get("/me", auth, getMe);
router.patch("/me/avatar", auth, updateMyAvatar);

export default router;
