import { PrismaClient } from "../../generated/prisma/index.js";
import { badRequest, forbidden, notFound, ok, serverError } from "../utils/response.js";
import { parsePaging, parseSort } from "../utils/query.js";
import { notifyAppointmentCreated, notifyAppointmentStatus } from "../utils/notifications.js";

const prisma = new PrismaClient();
const canViewAppointment = (user, appt) => {
    const role = String(user?.role || "").toUpperCase();
    if (role === "ADMIN") return true;
    if (role === "DOCTOR" && appt.doctorId === user.doctorId) return true; 
    if (role === "PATIENT" && appt.patientProfileId === user.patientProfileId) return true;
    return false;
};

async function getAppointmentOrFail(id, user) {
    const appt = await prisma.appointment.findUnique({ where: { id: Number(id) } });
    if (!appt) throw new Error("NOT_FOUND");
    if (!canViewAppointment(user, appt)) throw new Error("FORBIDDEN");
    return appt;
}

export const createAppointment = async (req, res) => {
    try {
        const user = req.user;
        const {
            doctorId,
            clinicId,
            scheduledAt,
            durationMinutes,
            dependentId,
            reason,
        } = req.body;

        if (!doctorId || !scheduledAt) {
            return badRequest(res, "doctorId & scheduledAt are required");
        }

        const dt = new Date(scheduledAt);
        if (Number.isNaN(dt.getTime())) {
            return badRequest(res, "Invalid scheduledAt");
        }

        const appt = await prisma.appointment.create({
            data: {
                patientProfileId: user.patientProfileId,
                dependentId: dependentId ? Number(dependentId) : null,
                doctorId: Number(doctorId),
                clinicId: clinicId ? Number(clinicId) : null,
                scheduledAt: dt,
                durationMinutes: durationMinutes ?? 30,
                status: "PENDING",
                reason,
            },
        });

        await notifyAppointmentCreated(appt.id, "PATIENT");

        return ok(res, { appointment: appt }, "Booked");
    } catch (e) {
        return serverError(res, e);
    }
};

export const listAppointments = async (req, res) => {
    try {
        const user = req.user;
        const { page, limit, skip } = parsePaging(req.query);

        const validSort = ["createdAt", "scheduledAt", "status"];
        const orderBy = parseSort(req.query, validSort, "scheduledAt");

        const { status, from, to, doctorId, patientProfileId, keyword } = req.query;

        const where = {};

        if (status) where.status = status; // PENDING/CONFIRMED...

        if (from || to) {
            const gte = from ? new Date(from) : null;
            const lte = to ? new Date(to) : null;

            if (gte && Number.isNaN(gte.getTime())) return badRequest(res, "Invalid from");
            if (lte && Number.isNaN(lte.getTime())) return badRequest(res, "Invalid to");

            where.scheduledAt = {
                ...(gte ? { gte } : {}),
                ...(lte ? { lte } : {}),
            };
        }

        if (doctorId) where.doctorId = Number(doctorId);
        if (patientProfileId) where.patientProfileId = Number(patientProfileId);

        const role = String(user?.role || "").toUpperCase();

        if (role === "DOCTOR") {
            if (user?.doctorId == null) {
                return forbidden(res, "Missing doctorId in token");
            }
            where.doctorId = Number(user.doctorId);
        }

        if (role === "PATIENT") {
            if (user?.patientProfileId == null) {
                return forbidden(res, "Missing patientProfileId in token");
            }
            where.patientProfileId = Number(user.patientProfileId);
        }

        if (keyword && String(keyword).trim()) {
            const kw = String(keyword).trim();

            where.OR = [
                // doctor name
                { doctor: { user: { fullName: { contains: kw } } } },
                // patient name
                { patient: { user: { fullName: { contains: kw } } } },
                // dependent name
                { dependent: { fullName: { contains: kw } } },
                // reason
                { reason: { contains: kw } },
            ];
        }

        const [items, total] = await Promise.all([
            prisma.appointment.findMany({
                where,
                skip,
                take: limit,
                orderBy,
                include: {
                    doctor: {
                        select: {
                            id: true,
                            user: { select: { fullName: true, phone: true, email: true, avatar: true } },
                            specialty: { select: { id: true, name: true } },
                            clinic: { select: { id: true, name: true } },
                        },
                    },
                    patient: {
                        select: {
                            id: true,
                            user: { select: { fullName: true, phone: true, email: true, avatar: true } },
                        },
                    },
                    dependent: { select: { id: true, fullName: true } },
                    clinic: { select: { id: true, name: true, address: true } },
                },
            }),
            prisma.appointment.count({ where }),
        ]);

        return ok(res, { items, page, limit, total });
    } catch (err) {
        console.error("listAppointments error:", err);
        return serverError(res, err);
    }
};

export const getAppointment = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) return badRequest(res, "Invalid appointment id");

        const appt = await prisma.appointment.findUnique({
            where: { id },
            include: {
                doctor: {
                    select: {
                        id: true,
                        user: { select: { fullName: true, phone: true, email: true, avatar: true } },
                        specialty: { select: { id: true, name: true } },
                        clinic: { select: { id: true, name: true, address: true } },
                    },
                },
                patient: {
                    select: {
                        id: true,
                        user: { select: { fullName: true, phone: true, email: true, avatar: true } },
                        dob: true,
                        gender: true,
                        address: true,
                        insuranceCode: true,
                    },
                },
                dependent: { select: { id: true, fullName: true, dob: true, gender: true, relationship: true } },
                clinic: { select: { id: true, name: true, address: true, phone: true } },
                medicalRecord: true,
                feedback: true,
            },
        });

        if (!appt) return notFound(res, "Appointment not found");
        if (!canViewAppointment(req.user, appt)) return forbidden(res);

        return ok(res, { appointment: appt });
    } catch (err) {
        return serverError(res, err);
    }
};

export const cancelAppointment = async (req, res) => {
    try {
        const user = req.user;
        const id = Number(req.params.id);
        const { cancelReason } = req.body || {};

        if (Number.isNaN(id)) return badRequest(res, "Invalid appointment id");

        const appt = await getAppointmentOrFail(id, user);

        const role = String(user?.role || "").toUpperCase();

        if (role === "PATIENT" && appt.patientProfileId !== user.patientProfileId) {
            return forbidden(res);
        }

        const s = String(appt.status || "").toUpperCase();
        if (["COMPLETED", "CANCELLED_BY_PATIENT", "CANCELLED_BY_DOCTOR", "NO_SHOW"].includes(s)) {
            return badRequest(res, "Cannot cancel this appointment");
        }

        const newStatus = role === "DOCTOR" ? "CANCELLED_BY_DOCTOR" : "CANCELLED_BY_PATIENT";

        const updated = await prisma.appointment.update({
            where: { id },
            data: {
                status: newStatus,
                cancelReason: cancelReason?.trim() || null,
            },
        });

        await notifyAppointmentStatus(updated.id, newStatus, role);

        return ok(res, { appointment: updated }, "Cancelled");
    } catch (e) {
        if (e.message === "NOT_FOUND") return notFound(res);
        if (e.message === "FORBIDDEN") return forbidden(res);
        return serverError(res, e);
    }
};


export const confirmAppointment = async (req, res) => {
    try {
        const user = req.user;
        const id = Number(req.params.id);

        if (Number.isNaN(id)) {
            return badRequest(res, "Invalid appointment id");
        }

        const appt = await prisma.appointment.findUnique({ where: { id } });
        if (!appt) return notFound(res, "Appointment not found");
        if (!canViewAppointment(user, appt)) return forbidden(res);

        await prisma.appointment.update({
            where: { id },
            data: { status: "CONFIRMED" },
        });

        await notifyAppointmentStatus(id, "CONFIRMED", String(user?.role || "").toUpperCase());

        return ok(res, {}, "Confirmed");
    } catch (err) {
        return serverError(res, err);
    }
};

export const completeAppointment = async (req, res) => {
    try {
        const user = req.user;
        const id = Number(req.params.id);

        if (Number.isNaN(id)) return badRequest(res, "Invalid appointment id");

        const appt = await prisma.appointment.findUnique({ where: { id } });
        if (!appt) return notFound(res, "Appointment not found");
        if (!canViewAppointment(user, appt)) return forbidden(res);

        await prisma.appointment.update({
            where: { id },
            data: { status: "COMPLETED" },
        });

        await notifyAppointmentStatus(id, "COMPLETED", String(user?.role || "").toUpperCase());

        return ok(res, {}, "Completed");
    } catch (err) {
        return serverError(res, err);
    }
};

export const rescheduleAppointment = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { scheduledAt, cancelReason } = req.body || {};
        const user = req.user;

        if (Number.isNaN(id)) return badRequest(res, "Invalid appointment id");

        const appt = await getAppointmentOrFail(id, user);

        const role = String(user?.role || "").toUpperCase();
        const cancelStatus =
            role === "DOCTOR"
                ? "CANCELLED_BY_DOCTOR"
                : role === "PATIENT"
                    ? "CANCELLED_BY_PATIENT"
                    : "CANCELLED_BY_DOCTOR";

        if (role === "PATIENT" && appt.patientProfileId !== user.patientProfileId) {
            return forbidden(res);
        }

        const s = String(appt.status || "").toUpperCase();
        if (["COMPLETED", "CANCELLED_BY_PATIENT", "CANCELLED_BY_DOCTOR", "NO_SHOW"].includes(s)) {
            return badRequest(res, "Cannot reschedule this appointment");
        }

        const dt = new Date(scheduledAt);
        if (Number.isNaN(dt.getTime())) {
            return badRequest(res, "Invalid scheduledAt");
        }

        const newAppt = await prisma.$transaction(async (tx) => {
            const created = await tx.appointment.create({
                data: {
                    patientProfileId: appt.patientProfileId,
                    dependentId: appt.dependentId,
                    doctorId: appt.doctorId,
                    clinicId: appt.clinicId,
                    scheduledAt: dt,
                    durationMinutes: appt.durationMinutes,
                    reason: appt.reason,
                    status: "PENDING",
                    rescheduledFromId: appt.id,
                    medicalRecordId: appt.medicalRecordId ?? null,
                },
            });

            await tx.appointment.update({
                where: { id: appt.id },
                data: {
                    status: cancelStatus,
                    cancelReason: cancelReason?.trim() || "Đổi lịch",
                },
            });

            return created;
        });

        await notifyAppointmentStatus(appt.id, "RESCHEDULED", role);
        await notifyAppointmentCreated(newAppt.id, role);

        return ok(res, { appointment: newAppt }, "Rescheduled");
    } catch (e) {
        if (e.message === "NOT_FOUND") return notFound(res);
        if (e.message === "FORBIDDEN") return forbidden(res);
        return serverError(res, e);
    }
};


function makeMeta(role) {
    if (role === "PATIENT") {
        return { type: "FOLLOW_UP", createdBy: "PATIENT", need: "DOCTOR", doctorOk: false, patientOk: true };
    }
    return { type: "FOLLOW_UP", createdBy: role, need: "PATIENT", doctorOk: true, patientOk: false };
}

export const createFollowUpFromAppointment = async (req, res) => {
    try {
        const role = String(req.user?.role || "").toUpperCase();
        if (role !== "DOCTOR" && role !== "ADMIN") return forbidden(res);

        const fromId = Number(req.params.id);
        if (Number.isNaN(fromId)) return badRequest(res, "Invalid appointment id");

        const { scheduledAt, durationMinutes, reason, clinicId } = req.body || {};

        const fromAppt = await prisma.appointment.findUnique({ where: { id: fromId } });
        if (!fromAppt) return notFound(res, "Appointment not found");
        if (!canViewAppointment(req.user, fromAppt)) return forbidden(res);

        const dt = new Date(scheduledAt);
        if (Number.isNaN(dt.getTime())) return badRequest(res, "scheduledAt không hợp lệ");

        const newAppt = await prisma.appointment.create({
            data: {
                doctorId: fromAppt.doctorId,
                patientProfileId: fromAppt.patientProfileId,
                dependentId: fromAppt.dependentId,
                clinicId: clinicId ? Number(clinicId) : fromAppt.clinicId,
                scheduledAt: dt,
                durationMinutes: durationMinutes ? Number(durationMinutes) : fromAppt.durationMinutes,
                reason: reason || "Tái khám",
                status: "PENDING",
                medicalRecordId: fromAppt.medicalRecordId ?? null,
            },
        });

        await notifyAppointmentCreated(newAppt.id, role);

        return ok(res, { appointment: newAppt }, "Follow-up created");
    } catch (e) {
        return serverError(res, e);
    }
};

export async function createFollowUp(req, res) {
    try {
        const role = String(req.user?.role || "").toUpperCase();

        const {
            patientProfileId,
            doctorId,
            clinicId,
            scheduledAt,
            durationMinutes,
            reason,
            fromAppointmentId,
        } = req.body;

        const pid = Number(patientProfileId);
        if (!pid || Number.isNaN(pid)) return badRequest(res, "patientProfileId không hợp lệ");

        let did = null;
        if (role === "DOCTOR") {
            did = Number(req.user?.doctorId);
            if (!did) return forbidden(res, "Thiếu doctorId trong token");
        } else {
            did = Number(doctorId);
            if (!did || Number.isNaN(did)) return badRequest(res, "doctorId là bắt buộc");
        }

        const dt = new Date(scheduledAt);
        if (Number.isNaN(dt.getTime())) return badRequest(res, "scheduledAt không hợp lệ");

        let medicalRecordId = null;
        if (fromAppointmentId) {
            const fromAppt = await prisma.appointment.findUnique({
                where: { id: Number(fromAppointmentId) },
                select: { medicalRecordId: true, patientProfileId: true, doctorId: true },
            });
            if (fromAppt) {
                medicalRecordId = fromAppt.medicalRecordId ?? null;
            }
        }

        const appt = await prisma.appointment.create({
            data: {
                doctorId: did,
                patientProfileId: pid,
                clinicId: clinicId ? Number(clinicId) : null,
                scheduledAt: dt,
                durationMinutes: durationMinutes ? Number(durationMinutes) : null,
                reason: reason || "Tái khám",
                status: "PENDING",
                cancelReason: null,

                medicalRecordId,
            },
        });

        await notifyAppointmentCreated(appt.id, role);

        return ok(res, { appointment: appt }, "OK");
    } catch (e) {
        return serverError(res, e);
    }
}

export const upsertMedicalRecordForAppointment = async (req, res) => {
    try {
        const role = String(req.user?.role || "").toUpperCase();
        if (role !== "DOCTOR" && role !== "ADMIN") return forbidden(res);

        const appointmentId = Number(req.params.id);
        if (Number.isNaN(appointmentId)) return badRequest(res, "Invalid appointment id");

        const { diagnosis, treatmentPlan, note, followupDate } = req.body || {};

        const appt = await prisma.appointment.findUnique({
            where: { id: appointmentId },
            select: {
                id: true,
                doctorId: true,
                patientProfileId: true,
                medicalRecordId: true,
            },
        });
        if (!appt) return notFound(res, "Appointment not found");
        if (!canViewAppointment(req.user, appt)) return forbidden(res);

        const result = await prisma.$transaction(async (tx) => {
            if (!appt.medicalRecordId) {
                const created = await tx.medicalRecord.create({
                    data: {
                        patientProfileId: appt.patientProfileId,
                        doctorId: appt.doctorId,
                        diagnosis: diagnosis ?? null,
                        treatmentPlan: treatmentPlan ?? null,
                        note: note ?? null,
                        followupDate: followupDate ? new Date(followupDate) : null,
                    },
                });

                await tx.appointment.update({
                    where: { id: appt.id },
                    data: { medicalRecordId: created.id },
                });

                return { medicalRecord: created, created: true };
            }

            const updated = await tx.medicalRecord.update({
                where: { id: appt.medicalRecordId },
                data: {
                    diagnosis: diagnosis ?? undefined,
                    treatmentPlan: treatmentPlan ?? undefined,
                    note: note ?? undefined,
                    followupDate: followupDate ? new Date(followupDate) : undefined,
                },
            });

            return { medicalRecord: updated, created: false };
        });

        return ok(res, result, "Saved");
    } catch (e) {
        return serverError(res, e);
    }
};

export async function listBusySlots(req, res, next) {
    try {
        const doctorId = Number(req.query.doctorId);
        const from = req.query.from ? new Date(String(req.query.from)) : null;
        const to = req.query.to ? new Date(String(req.query.to)) : null;

        if (!doctorId || Number.isNaN(doctorId)) {
            return res.status(400).json({ message: "doctorId is required" });
        }
        if (!from || !to || Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
            return res.status(400).json({ message: "from/to (ISO) are required" });
        }

        const items = await prisma.appointment.findMany({
            where: {
                doctorId,
                scheduledAt: { gte: from, lt: to },
                status: {
                    notIn: ["CANCELLED_BY_PATIENT", "CANCELLED_BY_DOCTOR"],
                },
            },
            select: {
                scheduledAt: true,
                durationMinutes: true,
                status: true, 
            },
            orderBy: { scheduledAt: "asc" },
        });
        return res.json({
            items: items.map((a) => ({
                scheduledAt: a.scheduledAt,
                durationMinutes: a.durationMinutes,
                status: a.status,
            })),
        });
    } catch (e) {
        return next(e);
    }
}

