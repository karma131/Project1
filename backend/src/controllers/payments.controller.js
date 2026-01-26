import { PrismaClient } from "../../generated/prisma/index.js";
import { badRequest, forbidden, notFound, ok, serverError } from "../utils/response.js";

const prisma = new PrismaClient();

// =====================================================
// POST /api/payments
// PATIENT tạo payment (đã upload bill lên Cloudinary)
// =====================================================
export const createPayment = async (req, res) => {
  try {
    const { medicalRecordId, amount, billUrl } = req.body;

    if (!medicalRecordId || !amount || !billUrl) {
      return badRequest(res, "Missing data");
    }

    const record = await prisma.medicalRecord.findUnique({
      where: { id: Number(medicalRecordId) },
    });

    if (!record) return notFound(res, "Medical record not found");
    if (record.patientProfileId !== req.user.patientProfileId) {
      return forbidden(res);
    }

    const remaining =
      Number(record.totalAmount) - Number(record.paidAmount);

    if (amount <= 0 || amount > remaining) {
      return badRequest(res, "Invalid payment amount");
    }

    const payment = await prisma.payment.create({
      data: {
        medicalRecordId: record.id,
        patientProfileId: record.patientProfileId,
        amount,
        method: "TRANSFER",
        status: "PENDING",
        providerRef: billUrl,
      },
    });

    return ok(res, { payment });
  } catch (e) {
    return serverError(res, e);
  }
};

// =====================================================
// GET /api/payments/my
// PATIENT xem payment của mình
// =====================================================
export const listMyPayments = async (req, res) => {
  try {
    const items = await prisma.payment.findMany({
      where: {
        patientProfileId: req.user.patientProfileId,
      },
      include: {
        medicalRecord: { select: { id: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return ok(res, { items });
  } catch (e) {
    return serverError(res, e);
  }
};

// =====================================================
// GET /api/payments/pending
// ADMIN xem payment chờ duyệt
// =====================================================
export const listPendingPayments = async (req, res) => {
  try {
    const items = await prisma.payment.findMany({
      where: { status: "PENDING" },
      include: {
        patient: {
          select: {
            id: true,
            user: { select: { fullName: true, phone: true } },
          },
        },
        medicalRecord: { select: { id: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return ok(res, { items });
  } catch (e) {
    return serverError(res, e);
  }
};
/**
 * GET /payments/history
 */
export const listPaymentHistory = async (req, res) => {
    try {
        const items = await prisma.payment.findMany({
            where: {
                status: { in: ["SUCCESS", "FAILED", "CANCELLED"] },
            },
            orderBy: { createdAt: "desc" },
            include: {
                patient: {
                    include: {
                        user: { select: { fullName: true } },
                    },
                },
                medicalRecord: true,
            },
        });

        return ok(res, { items });
    } catch (e) {
        return serverError(res, e);
    }
};
// =====================================================
// POST /api/payments/:id/approve
// ADMIN duyệt payment
// =====================================================
export const approvePayment = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { medicalRecord: true },
    });

    if (!payment) return notFound(res, "Payment not found");
    if (payment.status !== "PENDING") {
      return badRequest(res, "Payment is not pending");
    }

    await prisma.$transaction([
      prisma.payment.update({
        where: { id },
        data: {
          status: "SUCCESS",
          paidAt: new Date(),
        },
      }),
      prisma.medicalRecord.update({
        where: { id: payment.medicalRecordId },
        data: {
          paidAmount: { increment: payment.amount },
        },
      }),
    ]);

    return ok(res, "Approved");
  } catch (e) {
    return serverError(res, e);
  }
};

/**
 * POST /payments/:id/reject
 */
export const rejectPayment = async (req, res) => {
    try {
        const id = Number(req.params.id);

        const payment = await prisma.payment.findUnique({ where: { id } });
        if (!payment) return notFound(res, "Payment not found");
        if (payment.status !== "PENDING") {
            return badRequest(res, "Payment is not pending");
        }

        await prisma.payment.update({
            where: { id },
            data: { status: "FAILED" },
        });

        return ok(res, "Rejected");
    } catch (e) {
        return serverError(res, e);
    }
};