import { PrismaClient } from "../../generated/prisma/index.js";
import { badRequest, ok, serverError } from "../utils/response.js";
const prisma = new PrismaClient();

// GET /api/doctors/:doctorId/working-slots
export const listWorkingSlots = async (req, res) => {
    try {
        const doctorId = Number(req.params.doctorId);
        if (Number.isNaN(doctorId)) return badRequest(res, "doctorId invalid");

        const slots = await prisma.doctorWorkingSlot.findMany({
            where: { doctorId },
            orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
        });

        return ok(res, { slots });
    } catch (err) {
        return serverError(res, err);
    }
};

// POST /api/doctors/:doctorId/working-slots
// body: { dayOfWeek: 1..7, start: "08:00", end: "11:30", slotMinutes: 30, isActive: true }
export const createWorkingSlot = async (req, res) => {
    try {
        const doctorId = Number(req.params.doctorId);
        if (Number.isNaN(doctorId)) return badRequest(res, "doctorId invalid");

        const { dayOfWeek, start, end, slotMinutes, isActive = true } = req.body;

        if (dayOfWeek === undefined || !start || !end || !slotMinutes) {
            return badRequest(res, "dayOfWeek, start, end, slotMinutes are required");
        }

        const startTime = new Date(`1970-01-01T${start}:00.000Z`);
        const endTime = new Date(`1970-01-01T${end}:00.000Z`);

        const created = await prisma.doctorWorkingSlot.create({
            data: {
                doctorId,
                dayOfWeek: Number(dayOfWeek),
                startTime,
                endTime,
                slotMinutes: Number(slotMinutes),
                isActive: Boolean(isActive),
            },
        });

        return ok(res, { slot: created }, "Working slot created");
    } catch (err) {
        return serverError(res, err);
    }
};

// PUT /api/working-slots/:id
// body: { dayOfWeek?, start?, end?, slotMinutes?, isActive? }
export const updateWorkingSlot = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) return badRequest(res, "id invalid");

        const { dayOfWeek, start, end, slotMinutes, isActive } = req.body;

        const data = {};
        if (dayOfWeek !== undefined) data.dayOfWeek = Number(dayOfWeek);
        if (slotMinutes !== undefined) data.slotMinutes = Number(slotMinutes);
        if (isActive !== undefined) data.isActive = Boolean(isActive);
        if (start) data.startTime = new Date(`1970-01-01T${start}:00.000Z`);
        if (end) data.endTime = new Date(`1970-01-01T${end}:00.000Z`);

        const updated = await prisma.doctorWorkingSlot.update({
            where: { id },
            data,
        });

        return ok(res, { slot: updated }, "Working slot updated");
    } catch (err) {
        return serverError(res, err);
    }
};

// DELETE /api/working-slots/:id
export const deleteWorkingSlot = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) return badRequest(res, "id invalid");

        await prisma.doctorWorkingSlot.delete({ where: { id } });

        return ok(res, {}, "Working slot deleted");
    } catch (err) {
        return serverError(res, err);
    }
};
