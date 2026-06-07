import express from "express";
import { createStaff, listStaff, updateStaff } from "../controllers/staff.controller.js";
import { auth, rbac } from "../middlewares/auth.js";

const router = express.Router();

router.get("/", auth, rbac(["ADMIN"]), listStaff);
router.post("/", auth, rbac(["ADMIN"]), createStaff);
router.patch("/:id", auth, rbac(["ADMIN"]), updateStaff);

export default router;
