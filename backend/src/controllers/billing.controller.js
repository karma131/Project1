import { PrismaClient } from "../../generated/prisma/index.js";
import { forbidden, notFound, ok, serverError } from "../utils/response.js";

const prisma = new PrismaClient();

const roleUpper = (u) => String(u?.role || "").toUpperCase();

export const getMedicalRecordInvoice = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const record = await prisma.medicalRecord.findUnique({
      where: { id },
      include: {
        services: {
          include: { service: { select: { name: true } } },
        },
        payments: {
          orderBy: { createdAt: "desc" },
        },
        doctor: {
          select: {
            id: true,
            user: { select: { fullName: true } },
          },
        },
      },
    });

    if (!record) return notFound(res, "Medical record not found");

    const role = roleUpper(req.user);
    if (
      role === "PATIENT" &&
      record.patientProfileId !== req.user.patientProfileId
    ) {
      return forbidden(res);
    }

    if (
      role === "DOCTOR" &&
      Number(record.doctorId) !== Number(req.user.doctorId)
    ) {
      return forbidden(res);
    }

    return ok(res, {
      medicalRecordId: record.id,
      doctorName: record.doctor.user.fullName,
      services: record.services.map((s) => ({
        name: s.service.name,
        quantity: s.quantity,
        unitPrice: s.unitPrice,
        lineTotal: s.lineTotal,
      })),
      totalAmount: record.totalAmount,
      paidAmount: record.paidAmount,
      remainingAmount:
        Number(record.totalAmount) - Number(record.paidAmount),
      payments: record.payments,
    });
  } catch (e) {
    return serverError(res, e);
  }
};

function toNumber(x) {
    const n = Number(x);
    return Number.isNaN(n) ? null : n;
}

function toDecimalNumber(x) {
    const n = Number(x);
    if (Number.isNaN(n)) return null;
    if (n <= 0) return null;
    return n;
}

// =======================
// GET /api/billing/my-invoices
// =======================
export const getMyInvoices = async (req, res) => {
    try {
        const patientProfileId = toNumber(req.user?.patientProfileId);
        if (!patientProfileId) return forbidden(res, "Missing patientProfileId in token");

        const items = await prisma.medicalRecord.findMany({
            where: { patientProfileId },
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                createdAt: true,
                diagnosis: true,
                totalAmount: true,
                paidAmount: true,
                doctor: {
                    select: {
                        user: { select: { fullName: true } },
                        specialty: { select: { name: true } },
                    },
                },
            },
        });

        const mapped = items.map((m) => {
            const total = Number(m.totalAmount || 0);
            const paid = Number(m.paidAmount || 0);
            const remaining = Math.max(0, total - paid);

            return {
                id: m.id,
                createdAt: m.createdAt,
                diagnosis: m.diagnosis,
                doctorName: m.doctor?.user?.fullName || null,
                specialty: m.doctor?.specialty?.name || null,
                totalAmount: total,
                paidAmount: paid,
                remainingAmount: remaining,
                status: remaining <= 0 ? "PAID" : "UNPAID",
            };
        });

        return ok(res, { items: mapped });
    } catch (e) {
        return serverError(res, e);
    }
};

// =======================
// POST /api/billing/payments
// =======================
export const createPaymentForMedicalRecord = async (req, res) => {
    try {
        const patientProfileId = toNumber(req.user?.patientProfileId);
        if (!patientProfileId) return forbidden(res, "Missing patientProfileId in token");

        const medicalRecordId = toNumber(req.body?.medicalRecordId);
        const amount = toDecimalNumber(req.body?.amount);
        const method = String(req.body?.method || "TRANSFER").toUpperCase();
        const billUrl = String(req.body?.billUrl || "").trim();
        const note = req.body?.note ?? null;

        if (!medicalRecordId) return badRequest(res, "Invalid medicalRecordId");
        if (!amount) return badRequest(res, "Invalid amount");

        const record = await prisma.medicalRecord.findUnique({
            where: { id: medicalRecordId },
            select: { id: true, patientProfileId: true, totalAmount: true, paidAmount: true },
        });

        if (!record) return notFound(res, "Medical record not found");
        if (Number(record.patientProfileId) !== Number(patientProfileId)) {
            return forbidden(res, "You cannot pay for this medical record");
        }

        const total = Number(record.totalAmount || 0);
        const paid = Number(record.paidAmount || 0);
        const remaining = Math.max(0, total - paid);

        if (remaining <= 0) return badRequest(res, "Invoice already fully paid");
        if (amount > remaining) return badRequest(res, "Amount exceeds remaining amount");

        const payment = await prisma.payment.create({
            data: {
                medicalRecordId,
                patientProfileId,
                amount,
                method,
                status: "PENDING",
                providerRef: billUrl || null,
                note,
            },
        });

        return ok(res, { payment }, "Created payment (pending)");
    } catch (e) {
        return serverError(res, e);
    }
};

// =======================
// ADMIN: GET /api/billing/admin/payments?status=...
// =======================
export const adminListPayments = async (req, res) => {
    try {
        const status = String(req.query.status || "").trim().toUpperCase();
        const patientProfileId = toNumber(req.query.patientProfileId);

        const where = {};
        if (status) where.status = status;
        if (patientProfileId) where.patientProfileId = patientProfileId;

        const items = await prisma.payment.findMany({
            where,
            orderBy: { createdAt: "desc" },
            include: {
                medicalRecord: {
                    select: {
                        id: true,
                        totalAmount: true,
                        paidAmount: true,
                        patient: { select: { user: { select: { fullName: true, phone: true, email: true } } } },
                        doctor: { select: { user: { select: { fullName: true } } } },
                    },
                },
            },
        });

        const mapped = items.map((p) => {
            const mr = p.medicalRecord;
            const total = Number(mr?.totalAmount || 0);
            const paid = Number(mr?.paidAmount || 0);
            const remaining = Math.max(0, total - paid);

            return {
                id: p.id,
                medicalRecordId: p.medicalRecordId,
                patientProfileId: p.patientProfileId,
                patientName: mr?.patient?.user?.fullName || null,
                patientPhone: mr?.patient?.user?.phone || null,
                patientEmail: mr?.patient?.user?.email || null,
                doctorName: mr?.doctor?.user?.fullName || null,
                amount: Number(p.amount || 0),
                method: p.method,
                status: p.status,
                billUrl: p.providerRef,
                note: p.note,
                createdAt: p.createdAt,
                paidAt: p.paidAt,
                invoiceTotal: total,
                invoicePaid: paid,
                invoiceRemaining: remaining,
            };
        });

        return ok(res, { items: mapped });
    } catch (e) {
        return serverError(res, e);
    }
};

// =======================
// ADMIN: PATCH /api/billing/admin/payments/:id/approve
// =======================
export const adminApprovePayment = async (req, res) => {
    try {
        const id = toNumber(req.params.id);
        if (!id) return badRequest(res, "Invalid payment id");

        const result = await prisma.$transaction(async (tx) => {
            const payment = await tx.payment.findUnique({ where: { id } });
            if (!payment) throw new Error("NOT_FOUND");
            if (payment.status !== "PENDING") throw new Error("INVALID_STATUS");

            const record = await tx.medicalRecord.findUnique({
                where: { id: payment.medicalRecordId },
                select: { id: true, totalAmount: true, paidAmount: true },
            });
            if (!record) throw new Error("MR_NOT_FOUND");

            const total = Number(record.totalAmount || 0);
            const paid = Number(record.paidAmount || 0);
            const remaining = Math.max(0, total - paid);

            if (remaining <= 0) throw new Error("ALREADY_PAID");
            if (Number(payment.amount) > remaining) throw new Error("EXCEED_REMAINING");

            const updatedPayment = await tx.payment.update({
                where: { id },
                data: { status: "SUCCESS", paidAt: new Date() },
            });

            const updatedRecord = await tx.medicalRecord.update({
                where: { id: payment.medicalRecordId },
                data: { paidAmount: { increment: payment.amount } },
                select: { id: true, totalAmount: true, paidAmount: true },
            });

            return { updatedPayment, updatedRecord };
        });

        return ok(res, result, "Approved");
    } catch (e) {
        if (String(e?.message) === "NOT_FOUND") return notFound(res, "Payment not found");
        if (String(e?.message) === "INVALID_STATUS") return badRequest(res, "Payment is not pending");
        if (String(e?.message) === "MR_NOT_FOUND") return badRequest(res, "Medical record not found");
        if (String(e?.message) === "ALREADY_PAID") return badRequest(res, "Invoice already fully paid");
        if (String(e?.message) === "EXCEED_REMAINING") return badRequest(res, "Payment exceeds remaining amount");
        return serverError(res, e);
    }
};

// =======================
// ADMIN: PATCH /api/billing/admin/payments/:id/reject
// =======================
export const adminRejectPayment = async (req, res) => {
    try {
        const id = toNumber(req.params.id);
        if (!id) return badRequest(res, "Invalid payment id");

        const note = req.body?.note ?? null;

        const payment = await prisma.payment.findUnique({ where: { id } });
        if (!payment) return notFound(res, "Payment not found");
        if (payment.status !== "PENDING") return badRequest(res, "Payment is not pending");

        const updated = await prisma.payment.update({
            where: { id },
            data: { status: "FAILED", note: note ?? payment.note },
        });

        return ok(res, { payment: updated }, "Rejected");
    } catch (e) {
        return serverError(res, e);
    }
};

// =======================
// ADMIN: GET /api/billing/admin/invoices?keyword=&status=&page=&limit=
// status: PAID | UNPAID | "" (all)
// keyword: tìm theo medicalRecordId hoặc tên bệnh nhân
// =======================
export const adminListInvoices = async (req, res) => {
    try {
        const role = roleUpper(req.user);
        if (role !== "ADMIN") return forbidden(res);

        const keyword = String(req.query.keyword || "").trim();
        const status = String(req.query.status || "").trim().toUpperCase();

        const page = Math.max(1, Number(req.query.page || 1));
        const limit = Math.min(200, Math.max(1, Number(req.query.limit || 20)));
        const skip = (page - 1) * limit;

        const where = {};
        if (keyword) {
            const maybeId = Number(keyword);
            const or = [];

            if (!Number.isNaN(maybeId)) {
                or.push({ id: maybeId });
            }

            or.push({
                patient: {
                    user: {
                        fullName: { contains: keyword },
                    },
                },
            });

            where.OR = or;
        }

        // status filter dựa theo remainingAmount = total - paid
        // Prisma không filter computed field trực tiếp -> dùng điều kiện totalAmount/paidAmount:
        // UNPAID: totalAmount > paidAmount
        // PAID: totalAmount <= paidAmount
        if (status === "UNPAID") {
            where.totalAmount = { gt: prisma.medicalRecord.fields.paidAmount };
        }

        const [rows, totalCount] = await Promise.all([
            prisma.medicalRecord.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: "desc" },
                select: {
                    id: true,
                    createdAt: true,
                    diagnosis: true,
                    totalAmount: true,
                    paidAmount: true,
                    patientProfileId: true,
                    patient: {
                        select: {
                            id: true,
                            user: { select: { fullName: true, phone: true, email: true } },
                        },
                    },
                    doctor: {
                        select: {
                            id: true,
                            user: { select: { fullName: true } },
                            specialty: { select: { name: true } },
                        },
                    },
                },
            }),
            prisma.medicalRecord.count({ where }),
        ]);

        let mapped = rows.map((m) => {
            const totalAmount = Number(m.totalAmount || 0);
            const paidAmount = Number(m.paidAmount || 0);
            const remainingAmount = Math.max(0, totalAmount - paidAmount);

            return {
                medicalRecordId: m.id,
                createdAt: m.createdAt,
                diagnosis: m.diagnosis,
                patientProfileId: m.patientProfileId,
                patientName: m.patient?.user?.fullName || null,
                patientPhone: m.patient?.user?.phone || null,
                patientEmail: m.patient?.user?.email || null,
                doctorName: m.doctor?.user?.fullName || null,
                specialty: m.doctor?.specialty?.name || null,
                totalAmount,
                paidAmount,
                remainingAmount,
                status: remainingAmount <= 0 ? "PAID" : "UNPAID",
            };
        });

        if (status === "PAID") {
            mapped = mapped.filter((x) => x.status === "PAID");
        }
        if (status === "UNPAID") {
            mapped = mapped.filter((x) => x.status === "UNPAID");
        }

        return ok(res, {
            items: mapped,
            page,
            limit,
            total: totalCount,
        });
    } catch (e) {
        return serverError(res, e);
    }
};
