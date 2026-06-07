import { PrismaClient } from "../../generated/prisma/index.js";
import { ok, serverError } from "../utils/response.js";

const prisma = new PrismaClient();

const MONTH_LABELS = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12"];

function toNumber(value) {
  return Number(value || 0);
}

function lastMonths(count = 8) {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    return {
      label: MONTH_LABELS[date.getMonth()],
      start: date,
      end: next,
    };
  });
}

async function appointmentMonthlySeries() {
  const months = lastMonths(8);
  const counts = await Promise.all(
    months.map((month) =>
      prisma.appointment.count({
        where: {
          scheduledAt: {
            gte: month.start,
            lt: month.end,
          },
        },
      })
    )
  );

  return months.map((month, index) => ({
    label: month.label,
    count: counts[index],
  }));
}

export const overview = async (_req, res) => {
  try {
    const [
      doctors,
      patients,
      appointments,
      payments,
      totalDoctors,
      totalPatients,
      totalAppointments,
      completedAppointments,
      pendingAppointments,
      pendingPayments,
      revenueAgg,
      appointmentMonthly,
    ] = await Promise.all([
      prisma.doctor.findMany({
        take: 12,
        orderBy: { id: "desc" },
        include: {
          user: { select: { fullName: true, email: true, phone: true, avatar: true, status: true } },
          specialty: { select: { name: true } },
          appointments: { select: { patientProfileId: true } },
        },
      }),
      prisma.patientProfile.findMany({
        take: 12,
        orderBy: { id: "desc" },
        include: {
          user: { select: { fullName: true, email: true, phone: true, status: true, createdAt: true } },
          appointments: {
            orderBy: { scheduledAt: "desc" },
            take: 1,
            select: { scheduledAt: true, status: true, reason: true },
          },
        },
      }),
      prisma.appointment.findMany({
        take: 240,
        orderBy: { scheduledAt: "desc" },
        include: {
          patient: { select: { id: true, user: { select: { fullName: true } } } },
          doctor: { select: { id: true, user: { select: { fullName: true } } } },
        },
      }),
      prisma.payment.findMany({
        take: 80,
        orderBy: { createdAt: "desc" },
        include: {
          patient: { select: { id: true, user: { select: { fullName: true } } } },
        },
      }),
      prisma.doctor.count(),
      prisma.patientProfile.count(),
      prisma.appointment.count(),
      prisma.appointment.count({ where: { status: "COMPLETED" } }),
      prisma.appointment.count({ where: { status: "PENDING" } }),
      prisma.payment.count({ where: { status: "PENDING" } }),
      prisma.payment.aggregate({
        where: { status: "SUCCESS" },
        _sum: { amount: true },
      }),
      appointmentMonthlySeries(),
    ]);

    const mappedDoctors = doctors.map((doctor) => ({
      id: doctor.id,
      fullName: doctor.user?.fullName,
      email: doctor.user?.email,
      phone: doctor.user?.phone,
      specialty: doctor.specialty?.name || null,
      patientCount: new Set(doctor.appointments.map((item) => item.patientProfileId)).size,
      status: doctor.user?.status,
    }));

    const mappedPatients = patients.map((patient) => ({
      id: patient.id,
      fullName: patient.user?.fullName,
      email: patient.user?.email,
      phone: patient.user?.phone,
      status: patient.user?.status,
      createdAt: patient.user?.createdAt,
      lastVisit: patient.appointments?.[0]?.scheduledAt || null,
      lastVisitStatus: patient.appointments?.[0]?.status || null,
      diagnosis: patient.appointments?.[0]?.reason || "Khám tổng quát",
    }));

    return ok(res, {
      totals: {
        doctors: totalDoctors,
        patients: totalPatients,
        appointments: totalAppointments,
        completedAppointments,
        pendingAppointments,
        pendingPayments,
        revenue: toNumber(revenueAgg._sum.amount),
      },
      doctors: mappedDoctors,
      patients: mappedPatients,
      appointments,
      payments,
      appointmentMonthly,
    });
  } catch (error) {
    return serverError(res, error);
  }
};

export const appointmentStats = async (_req, res) => {
  try {
    return ok(res, { items: await appointmentMonthlySeries() });
  } catch (error) {
    return serverError(res, error);
  }
};

export const revenueStats = async (_req, res) => {
  try {
    const months = lastMonths(8);
    const items = await Promise.all(
      months.map(async (month) => {
        const result = await prisma.payment.aggregate({
          where: {
            status: "SUCCESS",
            paidAt: { gte: month.start, lt: month.end },
          },
          _sum: { amount: true },
        });
        return { label: month.label, amount: toNumber(result._sum.amount) };
      })
    );
    return ok(res, { items });
  } catch (error) {
    return serverError(res, error);
  }
};

export const doctorPerformance = async (_req, res) => {
  try {
    const doctors = await prisma.doctor.findMany({
      include: {
        user: { select: { fullName: true } },
        specialty: { select: { name: true } },
        appointments: { select: { status: true, patientProfileId: true } },
      },
      orderBy: { ratingCount: "desc" },
      take: 20,
    });

    return ok(res, {
      items: doctors.map((doctor) => ({
        id: doctor.id,
        fullName: doctor.user?.fullName,
        specialty: doctor.specialty?.name || null,
        completed: doctor.appointments.filter((item) => item.status === "COMPLETED").length,
        patients: new Set(doctor.appointments.map((item) => item.patientProfileId)).size,
      })),
    });
  } catch (error) {
    return serverError(res, error);
  }
};
