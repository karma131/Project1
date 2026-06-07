import { PrismaClient } from "../../generated/prisma/index.js";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * GET /api/patients
 */
export async function getPatients(req, res) {
  try {
    const role = String(req.user?.role || "").toUpperCase();
    const doctorId = req.user?.doctorId ? Number(req.user.doctorId) : null;
    const where = {};
    if (role === "DOCTOR") {
      if (!doctorId) {
        return res.status(403).json({ message: "Thiếu doctorId trong token" });
      }

      where.appointments = {
        some: {
          doctorId: doctorId,
        }
      }
    }
    const patients = await prisma.patientProfile.findMany({
      where,
      include: {
        user: true,
        appointments: {
          where: { status: "COMPLETED"},
          orderBy: { scheduledAt: "desc"},
          take: 1,
          select: {
            scheduledAt: true, 
            status: true, 
          }
        }
      },
      orderBy: { id: "desc"},
    });

    const mapped = patients.map((p) => ({
      id: p.id,
      fullName: p.user.fullName,
      email: p.user.email,
      avatar: p.user.avatar,
      avatarUrl: p.user.avatar,
      gender: p.gender,
      phone: p.user.phone,
      dob: p.dob, 
      lastVisit: p.appointments?.[0]?.scheduledAt || null,
      lastVisitStatus: p.appointments?.[0]?.status || null,
    }));

    return res.json({ data: mapped });
  } catch (err) {
    console.error("getPatients error:", err);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

/**
 * POST /api/patients
 */
export async function createPatient(req, res) {
  try {
    const { fullName, email, password, phone, gender } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        message: "Thiếu thông tin: fullName, email, password",
      });
    }

    // Kiểm tra email tồn tại
    const exist = await prisma.user.findUnique({ where: { email } });
    if (exist) return res.status(409).json({ message: "Email đã tồn tại" });

    const hash = await bcrypt.hash(password, 10);

    // Tạo user trước
    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        phone,
        passwordHash: hash,
        role: "PATIENT",
      },
    });

    // Tạo hồ sơ bệnh nhân
    const profile = await prisma.patientProfile.create({
      data: {
        userId: user.id,
        gender,
      },
      include: {
        user: true,
      },
    });

    return res.status(201).json({
      message: "Tạo bệnh nhân thành công",
      data: {
        id: profile.id,
        fullName: profile.user.fullName,
        gender: profile.gender,
        phone: profile.user.phone,
      },
    });
  } catch (err) {
    console.error("createPatient error:", err);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

/**
 * PUT /api/patients/:id
 */
export async function updatePatient(req, res) {
  try {
    const id = Number(req.params.id);
    const { fullName, gender, phone } = req.body;

    // Lấy thông tin patient
    const profile = await prisma.patientProfile.findUnique({
      where: { id },
    });

    if (!profile) return res.status(404).json({ message: "Không tìm thấy bệnh nhân" });

    // Update user + profile
    const updated = await prisma.patientProfile.update({
      where: { id },
      data: {
        gender,
        user: {
          update: {
            fullName,
            phone,
          },
        },
      },
      include: { user: true },
    });

    return res.json({
      message: "Cập nhật thành công",
      data: {
        id: updated.id,
        fullName: updated.user.fullName,
        gender: updated.gender,
        phone: updated.user.phone,
      },
    });
  } catch (err) {
    console.error("updatePatient error:", err);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

/**
 * DELETE /api/patients/:id
 */
export async function deletePatient(req, res) {
  try {
    const id = Number(req.params.id);

    const profile = await prisma.patientProfile.findUnique({
      where: { id },
    });

    if (!profile)
      return res.status(404).json({ message: "Không tìm thấy bệnh nhân" });

    // Xóa profile + user
    await prisma.$transaction([
      prisma.patientProfile.delete({ where: { id } }),
      prisma.user.delete({ where: { id: profile.userId } }),
    ]);

    return res.json({ message: "Xoá bệnh nhân & user thành công" });
  } catch (err) {
    console.error("deletePatient error:", err);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

/**
 * GET /api/patients/:id
 */
export async function getPatientById(req, res) {
    try {
        const id = Number(req.params.id);

        if (Number.isNaN(id)) {
            return res.status(400).json({ message: "ID bệnh nhân không hợp lệ" });
        }
        const role = String(req.user?.role || "").toUpperCase();
        const doctorId = req.user?.doctorId ? Number(req.user.doctorId) : null;
        if (role === "DOCTOR") {
          if (!doctorId) {
            return res.status(403).json({ message:"Thiếu doctorId trong token"});
          }

          const allowed = await prisma.appointment.findFirst({
            where: {
              doctorId: doctorId, 
              patientProfileId: id,
            },
            select: { id: true},
          })
          if (!allowed) {
            return res.status(403).json({ message: "Bạn không có quyền xem bệnh nhân này"})
          }
        }
        const profile = await prisma.patientProfile.findUnique({
            where: { id },
            include: {
                user: true,
                dependents: true,
                appointments: {
                    orderBy: { scheduledAt: "desc" },
                    include: {
                        doctor: {
                            include: {
                                user: true,
                                specialty: true,
                                clinic: true,
                            },
                        },
                        clinic: true,
                        dependent: true,
                        feedback: true,
                        medicalRecord: true,
                    },
                },
                medicalRecords: {
                    orderBy: { createdAt: "desc" },
                    include: {
                        doctor: {
                            include: {
                                user: true,
                                specialty: true,
                            },
                        },
                        appointment: true,
                    },
                },
            },
        });

        if (!profile) {
            return res.status(404).json({ message: "Không tìm thấy bệnh nhân" });
        }

        // Map dữ liệu trả frontend 
        const mapped = {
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
                status: profile.user.status,
            },

            dependents: profile.dependents.map((d) => ({
                id: d.id,
                fullName: d.fullName,
                gender: d.gender,
                dob: d.dob,
                relationship: d.relationship,
            })),

            appointments: profile.appointments.map((a) => ({
                id: a.id,
                scheduledAt: a.scheduledAt,
                status: a.status,
                reason: a.reason,
                cancelReason: a.cancelReason,

                clinic: a.clinic
                    ? {
                          id: a.clinic.id,
                          name: a.clinic.name,
                      }
                    : null,

                doctor: a.doctor
                    ? {
                          id: a.doctor.id,
                          degree: a.doctor.degree,
                          fullName: a.doctor.user.fullName,
                          specialty: a.doctor.specialty?.name || null,
                      }
                    : null,

                dependent: a.dependent
                    ? {
                          id: a.dependent.id,
                          fullName: a.dependent.fullName,
                          relationship: a.dependent.relationship,
                      }
                    : null,

                hasMedicalRecord: Boolean(a.medicalRecord),
                feedbackRating: a.feedback?.rating || null,
            })),

            medicalRecords: profile.medicalRecords.map((m) => ({
                id: m.id,
                createdAt: m.createdAt,
                diagnosis: m.diagnosis,
                treatmentPlan: m.treatmentPlan,
                note: m.note,
                followupDate: m.followupDate,

                doctor: {
                    id: m.doctor.id,
                    degree: m.doctor.degree || null,
                    fullName: m.doctor.user.fullName,
                    specialty: m.doctor.specialty?.name || null,
                },

                appointmentId: m.appointmentId,
            })),
        };

        return res.json({ data: mapped });
    } catch (err) {
        console.error("getPatientById error:", err);
        return res.status(500).json({ message: "Lỗi server" });
    }
}
