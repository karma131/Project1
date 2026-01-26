import express from "express";
import {
    listWorkingSlots,
    createWorkingSlot,
    updateWorkingSlot,
    deleteWorkingSlot,
} from "../controllers/doctorWorkingSlots.controller.js";

const router = express.Router();

router.get("/doctors/:doctorId/working-slots", listWorkingSlots);
router.post("/doctors/:doctorId/working-slots", createWorkingSlot);
router.put("/working-slots/:id", updateWorkingSlot);
router.delete("/working-slots/:id", deleteWorkingSlot);

export default router;
