import express from "express";
import { listServices, getService, createService, updateService, deleteService } from "../controllers/services.controller.js";
import { auth, rbac } from "../middlewares/auth.js";
const router = express.Router();

router.get("/", auth, rbac(["DOCTOR", "ADMIN"]), listServices);
router.get("/:id", auth, rbac(["DOCTOR", "ADMIN"]), getService);

router.post("/", auth, rbac(["ADMIN"]), createService);
router.patch("/:id", auth, rbac(["ADMIN"]), updateService);
router.delete("/:id", auth, rbac(["ADMIN"]), deleteService);

export default router;
