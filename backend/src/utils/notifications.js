import { PrismaClient } from "../../generated/prisma/index.js";

const prisma = new PrismaClient();

export async function createNotification({ userId, title, message, type = "SYSTEM", metadata }) {
  if (!userId || !title) return null;

  try {
    return await prisma.notification.create({
      data: {
        userId: Number(userId),
        title,
        message: message || null,
        type,
        metadata: metadata || undefined,
      },
    });
  } catch (error) {
    console.error("createNotification error:", error);
    return null;
  }
}

export async function notifyAppointmentCreated(appointmentId, actorRole = "") {
  const appt = await prisma.appointment.findUnique({
    where: { id: Number(appointmentId) },
    include: {
      doctor: { include: { user: true } },
      patient: { include: { user: true } },
    },
  });

  if (!appt) return;

  const role = String(actorRole || "").toUpperCase();
  const when = appt.scheduledAt
    ? new Date(appt.scheduledAt).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })
    : "";

  if (role === "PATIENT") {
    await createNotification({
      userId: appt.doctor?.userId,
      title: "Lịch hẹn mới",
      message: `${appt.patient?.user?.fullName || "Bệnh nhân"} đã đặt lịch khám lúc ${when}.`,
      type: "APPOINTMENT",
      metadata: { appointmentId: appt.id },
    });
    return;
  }

  await createNotification({
    userId: appt.patient?.userId,
    title: "Bạn có lịch hẹn mới",
    message: `${appt.doctor?.user?.fullName || "Bác sĩ"} đã tạo lịch hẹn lúc ${when}.`,
    type: "APPOINTMENT",
    metadata: { appointmentId: appt.id },
  });
}

export async function notifyAppointmentStatus(appointmentId, status, actorRole = "") {
  const appt = await prisma.appointment.findUnique({
    where: { id: Number(appointmentId) },
    include: {
      doctor: { include: { user: true } },
      patient: { include: { user: true } },
    },
  });

  if (!appt) return;

  const role = String(actorRole || "").toUpperCase();
  const patientUserId = appt.patient?.userId;
  const doctorUserId = appt.doctor?.userId;
  const targetUserId = role === "PATIENT" ? doctorUserId : patientUserId;

  const labels = {
    CONFIRMED: "Lịch hẹn đã được xác nhận",
    COMPLETED: "Lịch hẹn đã hoàn thành",
    CANCELLED_BY_PATIENT: "Lịch hẹn đã bị hủy",
    CANCELLED_BY_DOCTOR: "Lịch hẹn đã bị hủy",
    RESCHEDULED: "Lịch hẹn đã được đổi lịch",
  };

  await createNotification({
    userId: targetUserId,
    title: labels[status] || "Cập nhật lịch hẹn",
    message: `Lịch hẹn #${appt.id} vừa được cập nhật trạng thái ${status}.`,
    type: "APPOINTMENT",
    metadata: { appointmentId: appt.id, status },
  });
}
