import { PrismaClient } from "../../generated/prisma/index.js";
import { notifyAppointmentCreated, notifyAppointmentStatus } from "../utils/notifications.js";

const prisma = new PrismaClient();
const APPOINTMENT_SLOT_MINUTES = 30;

function getUserId(req) {
  return req.user?.userId ?? req.user?.id ?? null;
}

function parsePagination(query = {}) {
  const page = Math.max(1, Number(query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(query.limit || 10)));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function matchDayOfWeek(slotDayOfWeek, jsDay) {
  return Number(slotDayOfWeek) % 7 === jsDay;
}

function getTimeParts(value) {
  const d = new Date(value);
  return { h: d.getUTCHours(), m: d.getUTCMinutes() };
}

function dayRange(date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return Math.max(aStart, bStart) < Math.min(aEnd, bEnd);
}

function doctorWorksAt(doctor, scheduledAt, durationMinutes) {
  const dayStart = new Date(scheduledAt);
  dayStart.setHours(0, 0, 0, 0);
  const jsDay = dayStart.getDay();
  const startMs = scheduledAt.getTime();
  const endMs = startMs + Number(durationMinutes || 30) * 60000;

  return (doctor.workingSlots || []).some((slot) => {
    if (slot.isActive === false || !matchDayOfWeek(slot.dayOfWeek, jsDay)) return false;

    const { h: sh, m: sm } = getTimeParts(slot.startTime);
    const { h: eh, m: em } = getTimeParts(slot.endTime);

    const slotStart = new Date(dayStart);
    slotStart.setHours(sh, sm, 0, 0);

    const slotEnd = new Date(dayStart);
    slotEnd.setHours(eh, em, 0, 0);

    return startMs >= slotStart.getTime() && endMs <= slotEnd.getTime();
  });
}

async function chooseDoctorForAppointment({ doctorId, specialtyId, preferredDoctorId, scheduledAt, durationMinutes }) {
  const duration = Number(durationMinutes || APPOINTMENT_SLOT_MINUTES);
  const { start, end } = dayRange(scheduledAt);
  const startMs = scheduledAt.getTime();
  const endMs = startMs + duration * 60000;

  const where = doctorId
    ? { id: Number(doctorId) }
    : { specialtyId: Number(specialtyId) };

  const doctors = await prisma.doctor.findMany({
    where,
    include: {
      user: true,
      specialty: true,
      clinic: true,
      workingSlots: true,
      appointments: {
        where: {
          scheduledAt: { gte: start, lt: end },
          status: { in: ["PENDING", "CONFIRMED"] },
        },
        select: { id: true, scheduledAt: true, durationMinutes: true },
      },
    },
  });

  if (!doctors.length) {
    const err = new Error(doctorId ? "Không tìm thấy bác sĩ" : "Không tìm thấy bác sĩ thuộc chuyên khoa đã chọn");
    err.status = 404;
    throw err;
  }

  const candidates = doctors
    .filter((doctor) => doctorWorksAt(doctor, scheduledAt, duration))
    .map((doctor) => {
      const hasConflict = (doctor.appointments || []).some((appointment) => {
        const apptStart = new Date(appointment.scheduledAt).getTime();
        const apptEnd = apptStart + Number(appointment.durationMinutes || 30) * 60000;
        return overlaps(startMs, endMs, apptStart, apptEnd);
      });

      return {
        doctor,
        hasConflict,
        dailyLoad: (doctor.appointments || []).length,
      };
    })
    .filter((item) => !item.hasConflict);

  if (!candidates.length) {
    const err = new Error("Không có bác sĩ phù hợp hoặc còn trống trong khung giờ đã chọn");
    err.status = 409;
    throw err;
  }

  const preferred = preferredDoctorId
    ? candidates.find((item) => Number(item.doctor.id) === Number(preferredDoctorId))
    : null;

  if (preferred) return { doctor: preferred.doctor, assignmentReason: "Ưu tiên bác sĩ theo nguyện vọng của bệnh nhân" };

  const [best] = candidates.sort((a, b) => {
    if (a.dailyLoad !== b.dailyLoad) return a.dailyLoad - b.dailyLoad;
    const ratingA = Number(a.doctor.avgRating || 0);
    const ratingB = Number(b.doctor.avgRating || 0);
    if (ratingA !== ratingB) return ratingB - ratingA;
    return Number(b.doctor.experienceYears || 0) - Number(a.doctor.experienceYears || 0);
  });

  return { doctor: best.doctor, assignmentReason: "Tự phân công bác sĩ có tải công việc hợp lý nhất" };
}

async function getMyPatientProfileOrThrow(req) {
  const userId = getUserId(req);
  if (!userId) {
    const err = new Error("Thiếu userId trong token");
    err.status = 401;
    throw err;
  }

  const role = String(req.user?.role || "").toUpperCase();
  if (role !== "PATIENT") {
    const err = new Error("Không có quyền truy cập");
    err.status = 403;
    throw err;
  }

  const profile = await prisma.patientProfile.findUnique({
    where: { userId: Number(userId) },
    include: { user: true },
  });

  if (!profile) {
    const err = new Error("Không tìm thấy hồ sơ bệnh nhân");
    err.status = 404;
    throw err;
  }

  return profile;
}

/**
 * GET /api/patient/me
 */
export async function getMe(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);

    return res.json({
      data: {
        id: profile.id,
        gender: profile.gender,
        dob: profile.dob,
        address: profile.address,
        insuranceCode: profile.insuranceCode,
        note: profile.note,
        user: {
          id: profile.user.id,
          fullName: profile.user.fullName,
          email: profile.user.email,
          phone: profile.user.phone,
          avatar: profile.user.avatar,
          avatarUrl: profile.user.avatar,
          status: profile.user.status,
        },
      },
    });
  } catch (err) {
    console.error("patient portal getMe error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * PUT /api/patient/me
 * Body: { fullName, phone, gender, dob, address, insuranceCode, note }
 */
export async function updateMe(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);
    const { fullName, phone, gender, dob, address, insuranceCode, note } = req.body || {};

    const updated = await prisma.patientProfile.update({
      where: { id: profile.id },
      data: {
        gender: typeof gender === "undefined" ? profile.gender : gender,
        dob: typeof dob === "undefined" ? profile.dob : (dob ? new Date(dob) : null),
        address: typeof address === "undefined" ? profile.address : address,
        insuranceCode: typeof insuranceCode === "undefined" ? profile.insuranceCode : insuranceCode,
        note: typeof note === "undefined" ? profile.note : note,
        user: {
          update: {
            fullName: typeof fullName === "undefined" ? profile.user.fullName : fullName,
            phone: typeof phone === "undefined" ? profile.user.phone : phone,
          },
        },
      },
      include: { user: true },
    });

    return res.json({
      message: "Cập nhật thành công",
      data: {
        id: updated.id,
        gender: updated.gender,
        dob: updated.dob,
        address: updated.address,
        insuranceCode: updated.insuranceCode,
        note: updated.note,
        user: {
          id: updated.user.id,
          fullName: updated.user.fullName,
          email: updated.user.email,
          phone: updated.user.phone,
          avatar: updated.user.avatar,
          avatarUrl: updated.user.avatar,
          status: updated.user.status,
        },
      },
    });
  } catch (err) {
    console.error("patient portal updateMe error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * GET /api/patient/me/summary
 * Thống kê dashboard
 */
export async function getMySummary(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);
    const now = new Date();

    // upcoming: PENDING / CONFIRMED và scheduledAt >= now
    const upcomingCount = await prisma.appointment.count({
      where: {
        patientProfileId: profile.id,
        scheduledAt: { gte: now },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
    });

    const completedCount = await prisma.appointment.count({
      where: { patientProfileId: profile.id, status: "COMPLETED" },
    });

    return res.json({ data: { upcomingCount, completedCount } });
  } catch (err) {
    console.error("getMySummary error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * GET /api/patient/appointments
 * Query: page, limit, status
 */
export async function getMyAppointments(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);
    const { page, limit, skip } = parsePagination(req.query);

    const status = req.query.status ? String(req.query.status).toUpperCase() : null;

    const where = {
      patientProfileId: profile.id,
      ...(status ? { status } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        orderBy: { scheduledAt: "desc" },
        take: limit,
        skip,
        include: {
          clinic: true,
          dependent: true,
          feedback: true,
          medicalRecord: true,
          doctor: { include: { user: true, specialty: true, clinic: true } },
        },
      }),
      prisma.appointment.count({ where }),
    ]);

    const mapped = items.map((a) => ({
      id: a.id,
      scheduledAt: a.scheduledAt,
      status: a.status,
      reason: a.reason,
      cancelReason: a.cancelReason,
      clinic: a.clinic ? { id: a.clinic.id, name: a.clinic.name } : null,
      doctor: a.doctor
        ? {
            id: a.doctor.id,
            degree: a.doctor.degree ?? null,
            fullName: a.doctor.user.fullName,
            specialty: a.doctor.specialty?.name || null,
            clinic: a.doctor.clinic ? { id: a.doctor.clinic.id, name: a.doctor.clinic.name } : null,
          }
        : null,
      dependent: a.dependent
        ? { id: a.dependent.id, fullName: a.dependent.fullName, relationship: a.dependent.relationship }
        : null,
      hasMedicalRecord: Boolean(a.medicalRecord),
      feedbackRating: a.feedback?.rating || null,
    }));

    return res.json({
      data: mapped,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error("patient portal getMyAppointments error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * GET /api/patient/appointments/:id
 */
export async function getMyAppointmentById(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);
    const id = Number(req.params.id);

    if (Number.isNaN(id)) return res.status(400).json({ message: "ID lịch hẹn không hợp lệ" });

    const a = await prisma.appointment.findFirst({
      where: { id, patientProfileId: profile.id },
      include: {
        clinic: true,
        dependent: true,
        feedback: true,
        medicalRecord: true,
        doctor: { include: { user: true, specialty: true, clinic: true } },
      },
    });

    if (!a) return res.status(404).json({ message: "Không tìm thấy lịch hẹn" });

    return res.json({
      data: {
        id: a.id,
        scheduledAt: a.scheduledAt,
        status: a.status,
        reason: a.reason,
        cancelReason: a.cancelReason,
        clinic: a.clinic ? { id: a.clinic.id, name: a.clinic.name } : null,
        doctor: a.doctor
          ? {
              id: a.doctor.id,
              degree: a.doctor.degree ?? null,
              fullName: a.doctor.user.fullName,
              specialty: a.doctor.specialty?.name || null,
              clinic: a.doctor.clinic ? { id: a.doctor.clinic.id, name: a.doctor.clinic.name } : null,
            }
          : null,
        dependent: a.dependent
          ? { id: a.dependent.id, fullName: a.dependent.fullName, relationship: a.dependent.relationship }
          : null,
        hasMedicalRecord: Boolean(a.medicalRecord),
        feedbackRating: a.feedback?.rating || null,
      },
    });
  } catch (err) {
    console.error("patient portal getMyAppointmentById error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * POST /api/patient/appointments
 * Body: { doctorId, clinicId, scheduledAt, reason, dependentId? }
 */
export async function createAppointment(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);
    const { doctorId, specialtyId, preferredDoctorId, clinicId, scheduledAt, reason, dependentId } = req.body || {};

    if (!scheduledAt || (!doctorId && !specialtyId)) {
      return res.status(400).json({ message: "Thiếu scheduledAt và doctorId hoặc specialtyId" });
    }

    const when = new Date(scheduledAt);
    if (Number.isNaN(when.getTime())) {
      return res.status(400).json({ message: "scheduledAt không hợp lệ" });
    }

    if (when.getTime() <= Date.now()) {
      return res.status(400).json({ message: "Không thể đặt lịch trong quá khứ" });
    }

    const duration = APPOINTMENT_SLOT_MINUTES;

    if (specialtyId && Number.isNaN(Number(specialtyId))) {
      return res.status(400).json({ message: "specialtyId không hợp lệ" });
    }

    if (preferredDoctorId && Number.isNaN(Number(preferredDoctorId))) {
      return res.status(400).json({ message: "preferredDoctorId không hợp lệ" });
    }

    const { doctor, assignmentReason } = await chooseDoctorForAppointment({
      doctorId,
      specialtyId,
      preferredDoctorId,
      scheduledAt: when,
      durationMinutes: duration,
    });

    if (clinicId) {
      const clinic = await prisma.clinic.findUnique({
        where: { id: Number(clinicId) },
        select: { id: true },
      });
      if (!clinic) return res.status(404).json({ message: "Không tìm thấy bệnh viện" });
    }

    if (dependentId) {
      const dep = await prisma.dependent.findFirst({
        where: { id: Number(dependentId), patientId: profile.id },
        select: { id: true },
      });
      if (!dep) return res.status(400).json({ message: "dependentId không hợp lệ" });
    }

    const created = await prisma.appointment.create({
      data: {
        patientProfileId: profile.id,
        doctorId: Number(doctor.id),
        clinicId: clinicId ? Number(clinicId) : doctor.clinicId ?? null,
        dependentId: dependentId ? Number(dependentId) : null,
        scheduledAt: when,
        durationMinutes: duration,
        reason: reason ?? null,
        status: "PENDING",
      },
      include: {
        clinic: true,
        dependent: true,
        doctor: { include: { user: true, specialty: true, clinic: true } },
      },
    });

    await notifyAppointmentCreated(created.id, "PATIENT");

    return res.status(201).json({
      message: "Đặt lịch thành công",
      data: {
        ...created,
        assignmentReason,
      },
    });
  } catch (err) {
    console.error("patient portal createAppointment error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * PATCH /api/patient/appointments/:id/cancel
 * Body (optional): { cancelReason }
 */
export async function cancelAppointment(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);
    const id = Number(req.params.id);

    if (Number.isNaN(id)) return res.status(400).json({ message: "ID lịch hẹn không hợp lệ" });

    const appt = await prisma.appointment.findFirst({
      where: { id, patientProfileId: profile.id },
      select: { id: true, status: true },
    });

    if (!appt) return res.status(404).json({ message: "Không tìm thấy lịch hẹn" });

    if (!["PENDING", "CONFIRMED"].includes(appt.status)) {
      if (["CANCELLED_BY_PATIENT", "CANCELLED_BY_DOCTOR"].includes(appt.status)) {
        return res.status(400).json({ message: "Lịch hẹn đã bị hủy" });
      }
      if (appt.status === "COMPLETED") {
        return res.status(400).json({ message: "Không thể hủy lịch đã hoàn thành" });
      }
      if (appt.status === "NO_SHOW") {
        return res.status(400).json({ message: "Không thể hủy lịch đã đánh dấu vắng mặt" });
      }
      return res.status(400).json({ message: "Không thể hủy lịch hẹn ở trạng thái hiện tại" });
    }

    const cancelReason = req.body?.cancelReason ?? "Bệnh nhân hủy lịch";

    const updated = await prisma.appointment.update({
      where: { id },
      data: {
        status: "CANCELLED_BY_PATIENT",
        cancelReason,
      },
    });

    await notifyAppointmentStatus(updated.id, "CANCELLED_BY_PATIENT", "PATIENT");

    return res.json({ message: "Đã hủy lịch hẹn", data: updated });
  } catch (err) {
    console.error("cancelAppointment error:", err);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

/**
 * GET /api/patient/doctors
 * Query: q, specialtyId, clinicId, page, limit
 */
export async function getDoctors(req, res) {
  try {
    await getMyPatientProfileOrThrow(req);

    const { page, limit, skip } = parsePagination(req.query);
    const q = req.query.q ? String(req.query.q).trim() : "";
    const specialtyId = req.query.specialtyId ? Number(req.query.specialtyId) : null;
    const clinicId = req.query.clinicId ? Number(req.query.clinicId) : null;

    const where = {
      ...(specialtyId ? { specialtyId } : {}),
      ...(clinicId ? { clinicId } : {}),
      ...(q
        ? {
            user: { fullName: { contains: q, mode: "insensitive" } },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.doctor.findMany({
        where,
        orderBy: { id: "desc" },
        take: limit,
        skip,
        include: { user: true, specialty: true, clinic: true, workingSlots: true,},
      }),
      prisma.doctor.count({ where }),
    ]);

    const mapped = items.map((d) => ({
      id: d.id,
      degree: d.degree ?? null, 
      fullName: d.user.fullName,
      email: d.user.email,
      phone: d.user.phone,
      bio: d.bio,
      experienceYears: d.experienceYears,
      avgRating: d.avgRating,
      ratingCount: d.ratingCount,
      specialty: d.specialty?.name || null,
      workingSlots: (d.workingSlots || []).map((s) => ({
          id: s.id,
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
          slotMinutes: s.slotMinutes,
          isActive: s.isActive,
      })),
      clinic: d.clinic ? { id: d.clinic.id, name: d.clinic.name } : null,
    }));

    return res.json({
      data: mapped,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error("patient portal getDoctors error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * GET /api/patient/doctors/:id
 */
export async function getDoctorById(req, res) {
  try {
    await getMyPatientProfileOrThrow(req);

    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ message: "ID bác sĩ không hợp lệ" });

    const d = await prisma.doctor.findUnique({
      where: { id },
      include: { user: true, specialty: true, clinic: true, workingSlots: true, },
    });

    if (!d) return res.status(404).json({ message: "Không tìm thấy bác sĩ" });

    return res.json({
      data: {
        id: d.id,
        degree: d.degree ?? null,
        fullName: d.user.fullName,
        email: d.user.email,
        phone: d.user.phone,
        specialty: d.specialty?.name || null,
        clinic: d.clinic ? { id: d.clinic.id, name: d.clinic.name,} : null,
        bio: d.bio ?? null,
        experienceYears: d.experienceYears ?? null,
        avgRating: d.avgRating,
        ratingCount: d.ratingCount,
        workingSlots: (d.workingSlots || []).map((s) => ({
            id: s.id,
            dayOfWeek: s.dayOfWeek,
            startTime: s.startTime,
            endTime: s.endTime,
            slotMinutes: s.slotMinutes,
            isActive: s.isActive,
        })),
      },
    });
  } catch (err) {
    console.error("patient portal getDoctorById error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * GET /api/patient/medical-records
 * Query: page, limit
 */
export async function getMyMedicalRecords(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);
    const { page, limit, skip } = parsePagination(req.query);

    const where = { patientProfileId: profile.id };

    const [items, total] = await Promise.all([
      prisma.medicalRecord.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip,
        include: {
          doctor: { include: { user: true, specialty: true } },
          appointment: {
            select: { id: true, scheduledAt: true, status: true },
            orderBy: { scheduledAt: "desc" },
          },
        },
      }),
      prisma.medicalRecord.count({ where }),
    ]);

    const mapped = items.map((m) => ({
      id: m.id,
      createdAt: m.createdAt,
      diagnosis: m.diagnosis,
      treatmentPlan: m.treatmentPlan,
      note: m.note,
      followupDate: m.followupDate,
      doctor: m.doctor
        ? {
            id: m.doctor.id,
            fullName: m.doctor.user.fullName,
            specialty: m.doctor.specialty?.name || null,
          }
        : null,
      appointments: (m.appointment || []).map((a) => ({
        id: a.id,
        scheduledAt: a.scheduledAt,
        status: a.status,
      })),
    }));

    return res.json({
      data: mapped,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error("patient portal getMyMedicalRecords error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * GET /api/patient/medical-records/:id
 */
export async function getMyMedicalRecordById(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);
    const id = Number(req.params.id);

    if (Number.isNaN(id)) return res.status(400).json({ message: "ID bệnh án không hợp lệ" });

    const m = await prisma.medicalRecord.findFirst({
      where: { id, patientProfileId: profile.id },
      include: {
        doctor: { include: { user: true, specialty: true } },
        appointment: {
          select: { id: true, scheduledAt: true, status: true },
          orderBy: { scheduledAt: "desc" },
        },
      },
    });

    if (!m) return res.status(404).json({ message: "Không tìm thấy bệnh án" });

    return res.json({
      data: {
        id: m.id,
        createdAt: m.createdAt,
        diagnosis: m.diagnosis,
        treatmentPlan: m.treatmentPlan,
        note: m.note,
        followupDate: m.followupDate,
        doctor: m.doctor
          ? {
              id: m.doctor.id,
              fullName: m.doctor.user.fullName,
              specialty: m.doctor.specialty?.name || null,
            }
          : null,
        appointments: (m.appointment || []).map((a) => ({
          id: a.id,
          scheduledAt: a.scheduledAt,
          status: a.status,
        })),
      },
    });
  } catch (err) {
    console.error("patient portal getMyMedicalRecordById error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * POST /api/patient/feedback
 * Body: { appointmentId, rating, comment? }
 */
export async function createFeedback(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);
    const { appointmentId, rating, comment } = req.body || {};

    if (!appointmentId || typeof rating === "undefined") {
      return res.status(400).json({ message: "Thiếu appointmentId, rating" });
    }

    const rateNum = Number(rating);
    if (Number.isNaN(rateNum) || rateNum < 1 || rateNum > 5) {
      return res.status(400).json({ message: "rating phải từ 1 đến 5" });
    }

    const appt = await prisma.appointment.findFirst({
      where: { id: Number(appointmentId), patientProfileId: profile.id },
      select: { id: true, doctorId: true, status: true },
    });

    if (!appt) return res.status(400).json({ message: "appointmentId không hợp lệ" });

    if (appt.status !== "COMPLETED") {
      return res.status(400).json({ message: "Chỉ có thể đánh giá sau khi khám (COMPLETED)" });
    }

    // chặn đánh giá trùng theo unique appointmentId
    const existed = await prisma.feedback.findUnique({
      where: { appointmentId: Number(appointmentId) },
      select: { id: true },
    });
    if (existed) return res.status(400).json({ message: "Lịch hẹn này đã được đánh giá" });

    const created = await prisma.feedback.create({
      data: {
        appointmentId: Number(appointmentId),
        patientProfileId: profile.id,
        doctorId: appt.doctorId,
        rating: rateNum,
        comment: comment ?? null,
      },
    });

    return res.status(201).json({ message: "Gửi feedback thành công", data: created });
  } catch (err) {
    console.error("patient portal createFeedback error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}

/**
 * GET /api/patient/feedback
 * Query: page, limit
 */
export async function getMyFeedback(req, res) {
  try {
    const profile = await getMyPatientProfileOrThrow(req);
    const { page, limit, skip } = parsePagination(req.query);

    const where = { patientProfileId: profile.id };

    const [items, total] = await Promise.all([
      prisma.feedback.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip,
        include: {
          doctor: { include: { user: true, specialty: true } },
          appointment: true,
        },
      }),
      prisma.feedback.count({ where }),
    ]);

    const mapped = items.map((f) => ({
      id: f.id,
      rating: f.rating,
      comment: f.comment,
      createdAt: f.createdAt,
      doctor: f.doctor
        ? {
            id: f.doctor.id,
            fullName: f.doctor.user.fullName,
            specialty: f.doctor.specialty?.name || null,
          }
        : null,
      appointmentId: f.appointmentId,
    }));

    return res.json({
      data: mapped,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error("patient portal getMyFeedback error:", err);
    return res.status(err.status || 500).json({ message: err.message || "Lỗi server" });
  }
}
