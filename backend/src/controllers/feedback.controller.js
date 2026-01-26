import { PrismaClient } from "../../generated/prisma/index.js";

const prisma = new PrismaClient();

function upper(s) {
    return String(s || "").toUpperCase();
}

async function resolvePatientProfileId(req) {
    if (req?.user?.patientProfileId) return req.user.patientProfileId;

    const userId = req?.user?.id;
    if (!userId) return null;

    const profile = await prisma.patientProfile.findUnique({
        where: { userId: Number(userId) },
        select: { id: true },
    });

    return profile?.id || null;
}

async function resolveDoctorId(req) {
    if (req?.user?.doctorId) return req.user.doctorId;

    const userId = req?.user?.id;
    if (!userId) return null;

    const doctor = await prisma.doctor.findUnique({
        where: { userId: Number(userId) },
        select: { id: true },
    });

    return doctor?.id || null;
}

function buildPaging(query) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 10)));
    const skip = (page - 1) * limit;
    return { page, limit, skip };
}

/**
 * GET /api/feedbacks?page&limit&doctorId&patientProfileId&appointmentId&rating&from&to&keyword
 */
export async function listFeedbacks(req, res) {
    try {
        const { page, limit, skip } = buildPaging(req.query);

        const doctorId = req.query.doctorId ? Number(req.query.doctorId) : undefined;
        const patientProfileId = req.query.patientProfileId ? Number(req.query.patientProfileId) : undefined;
        const appointmentId = req.query.appointmentId ? Number(req.query.appointmentId) : undefined;

        const rating = req.query.rating != null && req.query.rating !== ""
            ? Number(req.query.rating)
            : undefined;

        const from = req.query.from ? new Date(req.query.from) : undefined;
        const to = req.query.to ? new Date(req.query.to) : undefined;

        const keyword = String(req.query.keyword || req.query.q || "").trim();

        const role = upper(req?.user?.role);

        // Nếu là doctor: mặc định chỉ được xem feedback của chính mình
        let effectiveDoctorId = doctorId;
        if (role === "DOCTOR") {
            const myDoctorId = await resolveDoctorId(req);
            effectiveDoctorId = myDoctorId || doctorId;
        }

        // Nếu là patient: mặc định chỉ xem feedback do mình tạo
        let effectivePatientProfileId = patientProfileId;
        if (role === "PATIENT") {
            const myProfileId = await resolvePatientProfileId(req);
            effectivePatientProfileId = myProfileId || patientProfileId;
        }

        const where = {
            ...(effectiveDoctorId ? { doctorId: effectiveDoctorId } : {}),
            ...(effectivePatientProfileId ? { patientProfileId: effectivePatientProfileId } : {}),
            ...(appointmentId ? { appointmentId } : {}),
            ...(Number.isFinite(rating) ? { rating } : {}),
            ...(from || to ? {
                createdAt: {
                    ...(from ? { gte: from } : {}),
                    ...(to ? { lte: to } : {}),
                },
            } : {}),
            ...(keyword
                ? {
                      OR: [
                          { comment: { contains: keyword } },
                          {
                              patient: {
                                  user: { fullName: { contains: keyword } },
                              },
                          },
                          {
                              doctor: {
                                  user: { fullName: { contains: keyword } },
                              },
                          },
                      ],
                  }
                : {}),
        };

        const [total, items] = await Promise.all([
            prisma.feedback.count({ where }),
            prisma.feedback.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
                include: {
                    patient: { include: { user: true } },
                    doctor: { include: { user: true } },
                    appointment: true,
                },
            }),
        ]);

        return res.json({
            items,
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        });
    } catch (e) {
        return res.status(500).json({ message: e.message || "Server error" });
    }
}

/**
 * GET /api/feedbacks/:id
 */
export async function getFeedbackDetail(req, res) {
    try {
        const id = Number(req.params.id);
        if (!id) return res.status(400).json({ message: "Invalid id" });

        const feedback = await prisma.feedback.findUnique({
            where: { id },
            include: {
                patient: { include: { user: true } },
                doctor: { include: { user: true } },
                appointment: true,
            },
        });

        if (!feedback) return res.status(404).json({ message: "Feedback not found" });

        const role = upper(req?.user?.role);

        // Doctor chỉ xem feedback của mình
        if (role === "DOCTOR") {
            const myDoctorId = await resolveDoctorId(req);
            if (myDoctorId && feedback.doctorId !== myDoctorId) {
                return res.status(403).json({ message: "Forbidden" });
            }
        }

        // Patient chỉ xem feedback của mình
        if (role === "PATIENT") {
            const myProfileId = await resolvePatientProfileId(req);
            if (myProfileId && feedback.patientProfileId !== myProfileId) {
                return res.status(403).json({ message: "Forbidden" });
            }
        }

        return res.json({ data: feedback });
    } catch (e) {
        return res.status(500).json({ message: e.message || "Server error" });
    }
}

/**
 * POST /api/feedbacks
 * body: { appointmentId, rating, comment? }
 *
 * Rules:
 * - appointment phải thuộc patient đang đăng nhập
 * - status nên là COMPLETED (hoặc bạn nới rule)
 * - 1 appointment chỉ được feedback 1 lần 
 * - doctorId/patientProfileId lấy từ appointment 
 * - update Doctor.avgRating & Doctor.ratingCount
 */
export async function createFeedback(req, res) {
    try {
        const patientProfileId = await resolvePatientProfileId(req);
        if (!patientProfileId) {
            return res.status(400).json({ message: "Không xác định được patientProfileId" });
        }

        const appointmentId = Number(req.body?.appointmentId);
        const rating = Number(req.body?.rating);
        const comment = req.body?.comment != null ? String(req.body.comment).trim() : null;

        if (!appointmentId) return res.status(400).json({ message: "appointmentId is required" });
        if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({ message: "rating must be between 1 and 5" });
        }

        const appointment = await prisma.appointment.findUnique({
            where: { id: appointmentId },
            select: {
                id: true,
                patientProfileId: true,
                doctorId: true,
                status: true,
            },
        });

        if (!appointment) return res.status(404).json({ message: "Appointment not found" });

        if (appointment.patientProfileId !== patientProfileId) {
            return res.status(403).json({ message: "Bạn không có quyền đánh giá lịch hẹn này" });
        }

        // Rule: chỉ cho đánh giá khi khám xong
        if (upper(appointment.status) !== "COMPLETED") {
            return res.status(400).json({ message: "Chỉ được đánh giá sau khi lịch hẹn COMPLETED" });
        }

        const result = await prisma.$transaction(async (tx) => {
            const existed = await tx.feedback.findUnique({
                where: { appointmentId: appointmentId },
                select: { id: true },
            });
            if (existed) {
                throw new Error("Appointment đã được đánh giá rồi");
            }

            const created = await tx.feedback.create({
                data: {
                    appointmentId,
                    patientProfileId,
                    doctorId: appointment.doctorId,
                    rating,
                    comment,
                },
                include: {
                    patient: { include: { user: true } },
                    doctor: { include: { user: true } },
                    appointment: true,
                },
            });

            // Update rating stats của doctor
            const doctor = await tx.doctor.findUnique({
                where: { id: appointment.doctorId },
                select: { avgRating: true, ratingCount: true },
            });

            const oldCount = Number(doctor?.ratingCount || 0);
            const oldAvg = Number(doctor?.avgRating || 0);
            const newCount = oldCount + 1;
            const newAvg = (oldAvg * oldCount + rating) / newCount;

            await tx.doctor.update({
                where: { id: appointment.doctorId },
                data: {
                    ratingCount: newCount,
                    avgRating: newAvg,
                },
            });

            return created;
        });

        return res.status(201).json({ data: result, message: "Created feedback" });
    } catch (e) {
        if (String(e?.message || "").includes("Appointment đã được đánh giá rồi")) {
            return res.status(409).json({ message: e.message });
        }

        return res.status(500).json({ message: e.message || "Server error" });
    }
}

/**
 * GET /api/appointments/:id/feedback
 */
export async function getAppointmentFeedback(req, res) {
    try {
        const appointmentId = Number(req.params.id);
        if (!appointmentId) return res.status(400).json({ message: "Invalid appointment id" });

        const feedback = await prisma.feedback.findUnique({
            where: { appointmentId },
            include: {
                patient: { include: { user: true } },
                doctor: { include: { user: true } },
                appointment: true,
            },
        });

        if (!feedback) return res.status(404).json({ message: "Feedback not found" });

        const role = upper(req?.user?.role);

        if (role === "DOCTOR") {
            const myDoctorId = await resolveDoctorId(req);
            if (myDoctorId && feedback.doctorId !== myDoctorId) {
                return res.status(403).json({ message: "Forbidden" });
            }
        }

        if (role === "PATIENT") {
            const myProfileId = await resolvePatientProfileId(req);
            if (myProfileId && feedback.patientProfileId !== myProfileId) {
                return res.status(403).json({ message: "Forbidden" });
            }
        }

        return res.json({ data: feedback });
    } catch (e) {
        return res.status(500).json({ message: e.message || "Server error" });
    }
}
