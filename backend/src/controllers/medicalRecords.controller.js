// src/controllers/medicalRecords.controller.js
import { PrismaClient } from "../../generated/prisma/index.js";
import { badRequest, forbidden, notFound, ok, serverError } from "../utils/response.js";
import { parsePaging, parseSort } from "../utils/query.js";

const prisma = new PrismaClient();

function roleUpper(user) {
    return String(user?.role || "").toUpperCase();
}

function canDoctorAccessAppointment(user, appt) {
    const role = roleUpper(user);
    if (role === "ADMIN") return true;
    if (role === "DOCTOR" && Number(appt.doctorId) === Number(user?.doctorId)) return true;
    return false;
}

function canDoctorAccessRecord(user, record) {
    const role = roleUpper(user);
    if (role === "ADMIN") return true;
    if (role === "DOCTOR" && Number(record.doctorId) === Number(user?.doctorId)) return true;
    return false;
}

/**
 * GET services của medical record 
 */
export const listMedicalRecordServices = async (req, res) => {
  try {
    const medicalRecordId = Number(req.params.id);
    if (Number.isNaN(medicalRecordId)) return badRequest(res, "Invalid medicalRecordId");

    const record = await prisma.medicalRecord.findUnique({
      where: { id: medicalRecordId },
      include: {
        services: {
          include: { service: { select: { id: true, name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!record) return notFound(res, "Medical record not found");

    const role = roleUpper(req.user);
    if (role === "PATIENT" && record.patientProfileId !== req.user.patientProfileId) {
      return forbidden(res);
    }
    if (role !== "PATIENT" && !canDoctorAccessRecord(req.user, record)) {
      return forbidden(res);
    }

    return ok(res, { services: record.services });
  } catch (e) {
    return serverError(res, e);
  }
};

/**
 * POST thêm service vào medical record
 */
export const addServiceToMedicalRecord = async (req, res) => {
    try {
        const medicalRecordId = Number(req.params.id);
        const serviceId = Number(req.body?.serviceId);
        const quantity = Number(req.body?.quantity ?? 1);
        const note = req.body?.note;

        if (Number.isNaN(medicalRecordId)) {
            return badRequest(res, "Invalid medicalRecordId");
        }
        if (Number.isNaN(serviceId) || serviceId <= 0) {
            return badRequest(res, "Invalid serviceId");
        }
        if (!Number.isFinite(quantity) || quantity <= 0) {
            return badRequest(res, "Invalid quantity");
        }

        const record = await prisma.medicalRecord.findUnique({
            where: { id: medicalRecordId },
        });
        if (!record) return notFound(res, "Medical record not found");
        if (!canDoctorAccessRecord(req.user, record)) return forbidden(res);

        const service = await prisma.service.findUnique({
            where: { id: serviceId },
        });
        if (!service || !service.isActive) {
            return badRequest(res, "Service not found or inactive");
        }

        const unitPrice = service.price;

        const result = await prisma.$transaction(async (tx) => {
            // 1) kiểm tra đã có service trong record chưa (do @@unique([medicalRecordId, serviceId]))
            const existing = await tx.medicalRecordService.findUnique({
                where: {
                    medicalRecordId_serviceId: {
                        medicalRecordId,
                        serviceId,
                    },
                },
            });

            if (!existing) {
                const lineTotal = Number(unitPrice) * quantity;

                const item = await tx.medicalRecordService.create({
                    data: {
                        medicalRecordId,
                        serviceId,
                        unitPrice,
                        quantity,
                        lineTotal,
                        note: note ?? null,
                    },
                });

                await tx.medicalRecord.update({
                    where: { id: medicalRecordId },
                    data: {
                        totalAmount: { increment: lineTotal },
                    },
                });

                return { item, mode: "created" };
            }

            // 2) nếu đã có -> cộng dồn quantity
            const newQty = Number(existing.quantity) + quantity;
            const newLineTotal = Number(existing.unitPrice) * newQty;
            const diff = newLineTotal - Number(existing.lineTotal);

            const item = await tx.medicalRecordService.update({
                where: {
                    medicalRecordId_serviceId: {
                        medicalRecordId,
                        serviceId,
                    },
                },
                data: {
                    quantity: newQty,
                    lineTotal: newLineTotal,
                    note: note ?? existing.note,
                },
            });

            await tx.medicalRecord.update({
                where: { id: medicalRecordId },
                data: {
                    totalAmount: { increment: diff },
                },
            });

            return { item, mode: "updated" };
        });

        return ok(res, result, "Service added");
    } catch (e) {
        console.error("addServiceToMedicalRecord ERROR:", e);
        return serverError(res, e);
    }
};

/**
 * PUT cập nhật service 
 */
export const updateMedicalRecordService = async (req, res) => {
  try {
    const medicalRecordId = Number(req.params.id);
    const serviceId = Number(req.params.serviceId);
    const { quantity, note } = req.body;

    if (quantity != null && quantity <= 0) {
      return badRequest(res, "Invalid quantity");
    }

    const record = await prisma.medicalRecord.findUnique({
      where: { id: medicalRecordId },
    });
    if (!record) return notFound(res, "Medical record not found");
    if (!canDoctorAccessRecord(req.user, record)) return forbidden(res);

    const item = await prisma.medicalRecordService.findUnique({
      where: {
        medicalRecordId_serviceId: {
          medicalRecordId,
          serviceId,
        },
      },
    });
    if (!item) return notFound(res, "Service not found in record");

    const newQty = quantity ?? item.quantity;
    const newLineTotal = Number(item.unitPrice) * Number(newQty);
    const diff = newLineTotal - Number(item.lineTotal);

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.medicalRecordService.update({
        where: {
          medicalRecordId_serviceId: { medicalRecordId, serviceId },
        },
        data: {
          quantity: newQty,
          lineTotal: newLineTotal,
          note: note ?? undefined,
        },
      });

      await tx.medicalRecord.update({
        where: { id: medicalRecordId },
        data: {
          totalAmount: { increment: diff },
        },
      });

      return updated;
    });

    return ok(res, { item: result }, "Service updated");
  } catch (e) {
    return serverError(res, e);
  }
};

/**
 * DELETE xoá service khỏi medical record
 */
export const removeMedicalRecordService = async (req, res) => {
  try {
    const medicalRecordId = Number(req.params.id);
    const serviceId = Number(req.params.serviceId);

    const record = await prisma.medicalRecord.findUnique({
      where: { id: medicalRecordId },
    });
    if (!record) return notFound(res, "Medical record not found");
    if (!canDoctorAccessRecord(req.user, record)) return forbidden(res);

    const item = await prisma.medicalRecordService.findUnique({
      where: {
        medicalRecordId_serviceId: {
          medicalRecordId,
          serviceId,
        },
      },
    });
    if (!item) return notFound(res, "Service not found");

    await prisma.$transaction(async (tx) => {
      await tx.medicalRecordService.delete({
        where: {
          medicalRecordId_serviceId: { medicalRecordId, serviceId },
        },
      });

      await tx.medicalRecord.update({
        where: { id: medicalRecordId },
        data: {
          totalAmount: { decrement: item.lineTotal },
        },
      });
    });

    return ok(res, "Service removed");
  } catch (e) {
    return serverError(res, e);
  }
};

// =====================================================
// GET /doctor/appointments/:id/medical-record
// Lấy bệnh án gắn với appointment
// =====================================================
export const getMedicalRecordByAppointment = async (req, res) => {
    try {
        const appointmentId = Number(req.params.appointmentId);
        if (Number.isNaN(appointmentId)) return badRequest(res, "Invalid appointment id");

        const appt = await prisma.appointment.findUnique({
            where: { id: appointmentId },
            select: {
                id: true,
                doctorId: true,
                patientProfileId: true,
                medicalRecordId: true,
                medicalRecord: {
                    select: {
                        id: true,
                        patientProfileId: true,
                        doctorId: true,
                        diagnosis: true,
                        treatmentPlan: true,
                        note: true,
                        followupDate: true,
                        createdAt: true,
                    },
                },
            },
        });

        if (!appt) return notFound(res, "Appointment not found");
        if (!canDoctorAccessAppointment(req.user, appt)) return forbidden(res);

        return ok(res, {
            appointmentId: appt.id,
            medicalRecordId: appt.medicalRecordId,
            medicalRecord: appt.medicalRecord || null,
        });
    } catch (e) {
        return serverError(res, e);
    }
};


// =====================================================
// PUT /doctor/appointments/:id/medical-record
// Upsert bệnh án cho appointment:
// - Nếu appointment chưa có medicalRecordId -> create record mới + gắn vào appointment
// - Nếu đã có -> update record đó
// Optional: completeAfterSave=true -> set appointment.status = COMPLETED
// =====================================================
export const upsertMedicalRecordForAppointment = async (req, res) => {
    try {
        const appointmentId = Number(req.params.appointmentId);
        if (Number.isNaN(appointmentId)) return badRequest(res, "Invalid appointment id");

        const {
            diagnosis,
            treatmentPlan,
            note,
            followupDate,
            completeAfterSave,
        } = req.body || {};

        const appt = await prisma.appointment.findUnique({
            where: { id: appointmentId },
            select: {
                id: true,
                doctorId: true,
                patientProfileId: true,
                medicalRecordId: true,
                status: true,
            },
        });

        if (!appt) return notFound(res, "Appointment not found");
        if (!canDoctorAccessAppointment(req.user, appt)) return forbidden(res);

        const role = roleUpper(req.user);
        if (role !== "DOCTOR" && role !== "ADMIN") return forbidden(res);

        const followDt =
            followupDate == null || String(followupDate).trim() === ""
                ? null
                : new Date(followupDate);

        if (followDt && Number.isNaN(followDt.getTime())) {
            return badRequest(res, "Invalid followupDate");
        }

        const result = await prisma.$transaction(async (tx) => {
            let record = null;
            let created = false;

            if (!appt.medicalRecordId) {
                record = await tx.medicalRecord.create({
                    data: {
                        patientProfileId: appt.patientProfileId,
                        doctorId: appt.doctorId,
                        diagnosis: diagnosis ?? null,
                        treatmentPlan: treatmentPlan ?? null,
                        note: note ?? null,
                        followupDate: followDt,
                    },
                });

                await tx.appointment.update({
                    where: { id: appt.id },
                    data: { medicalRecordId: record.id },
                });

                created = true;
            } else {
                record = await tx.medicalRecord.update({
                    where: { id: appt.medicalRecordId },
                    data: {
                        diagnosis: (diagnosis !== undefined) ? (diagnosis ?? null) : undefined,
                        treatmentPlan: (treatmentPlan !== undefined) ? (treatmentPlan ?? null) : undefined,
                        note: (note !== undefined) ? (note ?? null) : undefined,
                        followupDate: (followDt !== undefined) ? (followDt ?? null) : undefined,
                    },
                });
            }

            if (completeAfterSave) {
                await tx.appointment.update({
                    where: { id: appt.id },
                    data: { status: "COMPLETED" },
                });
            }

            return { created, medicalRecord: record };
        });

        return ok(res, result, "Saved");
    } catch (e) {
        return serverError(res, e);
    }
};


// =====================================================
// GET /doctor/medical-records/:id
// Xem chi tiết bệnh án + list appointments đang gắn bệnh án đó
// =====================================================
export const getMedicalRecordDetail = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) return badRequest(res, "Invalid medical record id");

        const record = await prisma.medicalRecord.findUnique({
            where: { id },
            include: {
                patient: {
                    select: {
                        id: true,
                        user: { select: { fullName: true, phone: true, email: true } },
                        dob: true,
                        gender: true,
                        address: true,
                        insuranceCode: true,
                    },
                },
                doctor: {
                    select: {
                        id: true,
                        user: { select: { fullName: true, phone: true, email: true } },
                        specialty: { select: { id: true, name: true } },
                        clinic: { select: { id: true, name: true } },
                    },
                },
                appointment: {
                    select: {
                        id: true,
                        scheduledAt: true,
                        status: true,
                        reason: true,
                        clinic: { select: { id: true, name: true, address: true } },
                        doctorId: true,
                        patientProfileId: true,
                    },
                    orderBy: { scheduledAt: "desc" },
                },
            },
        });

        if (!record) return notFound(res, "Medical record not found");
        if (!canDoctorAccessRecord(req.user, record)) return forbidden(res);

        return ok(res, { medicalRecord: record });
    } catch (e) {
        return serverError(res, e);
    }
};

// =====================================================
// GET /doctor/medical-records?patientProfileId=&page=&limit=&sortBy=createdAt
// Danh sách bệnh án theo bệnh nhân (doctor chỉ xem record của mình)
// =====================================================
export const listMedicalRecords = async (req, res) => {
    try {
        const user = req.user;
        const role = roleUpper(user);

        const { page, limit, skip } = parsePaging(req.query);
        const validSort = ["createdAt", "followupDate", "id"];
        const orderBy = parseSort(req.query, validSort, "createdAt");

        const patientProfileId = req.query.patientProfileId ? Number(req.query.patientProfileId) : null;
        if (req.query.patientProfileId && Number.isNaN(patientProfileId)) {
            return badRequest(res, "Invalid patientProfileId");
        }

        const where = {};
        if (patientProfileId) where.patientProfileId = patientProfileId;

        if (role === "DOCTOR") {
            if (user?.doctorId == null) return forbidden(res, "Missing doctorId in token");
            where.doctorId = Number(user.doctorId);
        }

        if (role === "PATIENT") {
            if (user?.patientProfileId == null) return forbidden(res, "Missing patientProfileId in token");
            where.patientProfileId = Number(user.patientProfileId);
        }
        const [items, total] = await Promise.all([
            prisma.medicalRecord.findMany({
                where,
                skip,
                take: limit,
                orderBy,
                include: {
                    patient: { select: { id: true, user: { select: { fullName: true } } } },
                    doctor: { select: { id: true, user: { select: { fullName: true } } } },
                    appointment: {
                        select: { id: true, scheduledAt: true, status: true },
                        orderBy: { scheduledAt: "desc" },
                        take: 3, // preview 3 lịch gần nhất
                    },
                },
            }),
            prisma.medicalRecord.count({ where }),
        ]);

        return ok(res, { items, page, limit, total });
    } catch (e) {
        return serverError(res, e);
    }
};
