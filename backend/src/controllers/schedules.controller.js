import prisma from "../prisma/index.js";
import { badRequest, ok, serverError } from "../utils/response.js";

export const listDoctorSlots = async (req, res) => {
    try {
        const { doctorId } = req.params;
        const { from, to, status, serviceId } = req.query;

        const where = {
            doctorId,
            ...(status ? { status } : {}),
            ...(serviceId ? { serviceId } : {}),
            ...(from || to
                ? {
                    startTime: {
                        ...(from ? { gte: new Date(from) } : {}),
                        ...(to ? { lte: new Date(to) } : {}),
                    },
                }
                : {}),
        };

        const slots = await prisma.timeSlot.findMany({
            where,
            orderBy: { startTime: "asc" },
        });

        return ok(res, { slots });
    } catch (err) {
        return serverError(res, err);
    }
};

// body: { serviceId, fromDate, toDate, daily: [{ start:"08:00", end:"11:30" }, ...], slotMinutes: 30 }
export const generateSlots = async (req, res) => {
    try {
        const { doctorId } = req.params;
        const { serviceId, fromDate, toDate, daily, slotMinutes = 30 } = req.body;

        if (!serviceId || !fromDate || !toDate || !Array.isArray(daily) || daily.length === 0) {
            return badRequest(res, "serviceId, fromDate, toDate, daily are required");
        }

        const start = new Date(fromDate);
        const end = new Date(toDate);

        const created = [];

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, "0");
            const dd = String(d.getDate()).padStart(2, "0");

            for (const block of daily) {
                const s = new Date(`${yyyy}-${mm}-${dd}T${block.start}:00`);
                const e = new Date(`${yyyy}-${mm}-${dd}T${block.end}:00`);

                for (let t = new Date(s); t < e; t = new Date(t.getTime() + slotMinutes * 60000)) {
                    const t2 = new Date(t.getTime() + slotMinutes * 60000);

                    // tránh tạo trùng slot
                    const slot = await prisma.timeSlot.upsert({
                        where: {
                            doctorId_startTime_serviceId: {
                                doctorId,
                                startTime: t,
                                serviceId,
                            },
                        },
                        update: {},
                        create: {
                            doctorId,
                            serviceId,
                            startTime: t,
                            endTime: t2,
                            status: "available",
                        },
                    });

                    created.push(slot);
                }
            }
        }

        return ok(res, { count: created.length }, "Slots generated");
    } catch (err) {
        return serverError(res, err);
    }
};

export const closeSlot = async (req, res) => {
    try {
        const { slotId } = req.params;
        await prisma.timeSlot.update({ where: { id: slotId }, data: { status: "closed" } });
        return ok(res, {}, "Slot closed");
    } catch (err) {
        return serverError(res, err);
    }
};

export const openSlot = async (req, res) => {
    try {
        const { slotId } = req.params;
        await prisma.timeSlot.update({ where: { id: slotId }, data: { status: "available" } });
        return ok(res, {}, "Slot opened");
    } catch (err) {
        return serverError(res, err);
    }
};
