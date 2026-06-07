import { PrismaClient } from "../../generated/prisma/index.js";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * GET /api/doctors
 */
export async function getDoctors(req,res){
  try {
    const doctors = await prisma.doctor.findMany({
      include: { user:true, specialty:true, clinic:true, appointments: { select: { patientProfileId: true}}, },
      orderBy: { id: "desc" },
    });

    const mapped = doctors.map((d) => {
      const uniqPatients = new Set(
        (d.appointments || []).map((a) => a.patientProfileId)
      );

      return {
        id: d.id,
        degree: d.degree ?? null,
        fullName: d.user.fullName,
        email: d.user.email,
        phone: d.user.phone,
        avatar: d.user.avatar,
        avatarUrl: d.user.avatar,
        specialty: d.specialty?.name || null,
        clinic: d.clinic?.name || null,
        experienceYears: d.experienceYears,
        avgRating: String(d.avgRating ?? 0),
        ratingCount: d.ratingCount ?? 0,

        patientCount: uniqPatients.size, 
      };
    });

    return res.json({ data: mapped });
  } catch(err) {
    return res.status(500).json({message:"Lỗi server"});
  }
}

/**
 * POST /api/doctors
 */
export async function createDoctor(req, res) {
  try {
    const { fullName, email, password, phone, clinicId, specialtyId, bio, experienceYears, degree } = req.body;

    if (!fullName || !email || !password || !specialtyId) {
      return res.status(400).json({ message: "Thiếu thông tin bắt buộc (fullName, email, password, specialtyId)" });
    }
    
    const exist = await prisma.user.findUnique({ where: {email }});
    if (exist) {
      return res.status(409).json({ message: "Email đã tồn tại" });
    }   
    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        phone,
        passwordHash: hash,
        role: "DOCTOR",
      },
    });
    const doctor = await prisma.doctor.create({
      data: {
        userId: user.id,
        clinicId,
        specialtyId,
        degree,
        bio,
        experienceYears: experienceYears ? Number(experienceYears) : null,
      },
      include: {
        user: true,
        specialty: true,
        clinic: true,
      },
    });

    return res.status(201).json({ message: "Tạo bác sĩ thành công", data: doctor });
  } catch (error) {
    console.error("createDoctor error:", error);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

/**
 * GET /api/doctors/:id
 */
export async function getDoctorById(req, res) {
    try {
        const id = Number(req.params.id);

        if (Number.isNaN(id)) {
            return res.status(400).json({ message: "ID bác sĩ không hợp lệ" });
        }

        const doctor = await prisma.doctor.findUnique({
            where: { id },
            include: {
                user: true,
                specialty: true,
                clinic: true,
                workingSlots: {
                    where: { isActive: true },
                    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
                },
                appointments: {
                    orderBy: { scheduledAt: "desc" },
                    take: 20,
                    include: {
                        patient: {
                            include: { user: true },
                        },
                        dependent: true,
                    },
                },
            },
        });

        if (!doctor) {
            return res.status(404).json({ message: "Không tìm thấy bác sĩ" });
        }
        const mapped = {
            id: doctor.id,
            degree: doctor.degree ?? null,
            experienceYears: doctor.experienceYears,
            avgRating: Number(doctor.avgRating || 0),
            ratingCount: doctor.ratingCount,
            bio: doctor.bio,

            user: {
                id: doctor.user.id,
                fullName: doctor.user.fullName,
                email: doctor.user.email,
                phone: doctor.user.phone,
                avatar: doctor.user.avatar,
                avatarUrl: doctor.user.avatar,
                status: doctor.user.status,
            },

            specialty: doctor.specialty
                ? { id: doctor.specialty.id, name: doctor.specialty.name }
                : null,

            clinic: doctor.clinic
                ? {
                      id: doctor.clinic.id,
                      name: doctor.clinic.name,
                      address: doctor.clinic.address,
                      phone: doctor.clinic.phone,
                  }
                : null,

            workingSlots: doctor.workingSlots.map((s) => ({
                id: s.id,
                dayOfWeek: s.dayOfWeek, // 0..6
                startTime: s.startTime, // time
                endTime: s.endTime,     // time
                slotMinutes: s.slotMinutes,
                isActive: s.isActive,
            })),

            appointments: doctor.appointments.map((a) => ({
                id: a.id,
                scheduledAt: a.scheduledAt,
                status: a.status,
                reason: a.reason,
                cancelReason: a.cancelReason,
                patient: {
                    id: a.patient.id,
                    fullName: a.patient.user?.fullName || null,
                    phone: a.patient.user?.phone || null,
                    email: a.patient.user?.email || null,
                },
                dependent: a.dependent
                    ? {
                          id: a.dependent.id,
                          fullName: a.dependent.fullName,
                          relationship: a.dependent.relationship,
                      }
                    : null,
            })),
        };

        return res.json(mapped);
    } catch (err) {
        console.error("getDoctorDetail error:", err);
        return res.status(500).json({ message: "Lỗi server" });
    }
}


/**
 * PUT /api/doctors/:id
 */
export async function updateDoctor(req, res) {
    try {
        const id = Number(req.params.id);

        const {
            fullName,
            phone,
            specialtyId,
            clinicId,
            experienceYears,
            bio,
            status,
            degree,
        } = req.body;

        const doctor = await prisma.doctor.update({
            where: { id },
            data: {
                degree: degree === undefined ? undefined : degree ?? null,
                experienceYears: experienceYears === null || experienceYears === undefined
                    ? null
                    : Number(experienceYears),
                bio: bio ?? null,

                specialty: specialtyId
                    ? { connect: { id: Number(specialtyId) } }
                    : { disconnect: true },

                clinic: clinicId
                    ? { connect: { id: Number(clinicId) } }
                    : { disconnect: true },

                user: {
                    update: {
                        fullName: fullName ?? undefined,
                        phone: phone ?? undefined,
                        status: status ?? undefined,
                    },
                },
            },
            include: {
                user: true,
                specialty: true,
                clinic: true,
            },
        });

        return res.json({ message: "Cập nhật thành công", data: doctor });
    } catch (err) {
        console.error("updateDoctor error:", err);
        return res.status(500).json({ message: "Lỗi server" });
    }
}

/**
 * DELETE /api/doctors/:id
 */
export async function deleteDoctor(req, res) {
  try {
    const id = Number(req.params.id);

    // 1. Tìm doctor
    const doctor = await prisma.doctor.findUnique({
      where: { id },
    });

    if (!doctor) {
      return res.status(404).json({ message: "Không tìm thấy bác sĩ" });
    }

    // 2. Xóa doctor trước
    await prisma.doctor.delete({ where: { id } });

    // 3. Sau đó xóa user tương ứng
    await prisma.user.delete({ where: { id: doctor.userId } });

    return res.json({ message: "Xoá bác sĩ & user liên quan thành công" });

  } catch (err) {
    console.error("deleteDoctor error:", err);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

