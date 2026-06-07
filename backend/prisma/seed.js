// prisma/seed.js
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/prisma/index.js";

const prisma = new PrismaClient();

// ===== Helpers =====
function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne(arr) {
    return arr[randInt(0, arr.length - 1)];
}

function addDays(date, days) {
    return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function setTime(date, hh, mm = 0) {
    const d = new Date(date);
    d.setHours(hh, mm, 0, 0);
    return d;
}

function timeUTC(hhmm) {
    // Map TIME field (@db.Time) using dummy date
    return new Date(`1970-01-01T${hhmm}:00.000Z`);
}

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = randInt(0, i);
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

function isFuture(date) {
    return date.getTime() > startOfToday().getTime();
}

async function upsertDoctor({
    fullName,
    email,
    phone,
    plainPassword,
    clinicId,
    specialtyId,
    bio,
    experienceYears,
    degree,
}) {
    const hash = await bcrypt.hash(plainPassword, 10);

    const user = await prisma.user.upsert({
        where: { email },
        update: {
            fullName,
            phone,
            role: "DOCTOR",
            status: "ACTIVE",
        },
        create: {
            fullName,
            email,
            passwordHash: hash,
            phone,
            role: "DOCTOR",
            status: "ACTIVE",
        },
    });

    let doctor = await prisma.doctor.findFirst({ where: { userId: user.id } });
    if (!doctor) {
        doctor = await prisma.doctor.create({
            data: {
                userId: user.id,
                clinicId,
                specialtyId,
                degree: degree ?? null,
                bio,
                experienceYears,
            },
        });
    } else {
        doctor = await prisma.doctor.update({
            where: { id: doctor.id },
            data: {
                clinicId,
                specialtyId,
                degree: degree ?? doctor.degree ?? null,
                bio,
                experienceYears,
            },
        });
    }

    // Seed working slots (T2-T6: 08-12, 13:30-17:30)
    const slotTemplates = [
        { dayOfWeek: 1, start: "08:00", end: "12:00" },
        { dayOfWeek: 1, start: "13:30", end: "17:30" },
        { dayOfWeek: 2, start: "08:00", end: "12:00" },
        { dayOfWeek: 2, start: "13:30", end: "17:30" },
        { dayOfWeek: 3, start: "08:00", end: "12:00" },
        { dayOfWeek: 3, start: "13:30", end: "17:30" },
        { dayOfWeek: 4, start: "08:00", end: "12:00" },
        { dayOfWeek: 4, start: "13:30", end: "17:30" },
        { dayOfWeek: 5, start: "08:00", end: "12:00" },
        { dayOfWeek: 5, start: "13:30", end: "17:30" },
    ];

    await prisma.doctorWorkingSlot.deleteMany({ where: { doctorId: doctor.id } });
    await prisma.doctorWorkingSlot.createMany({
        data: slotTemplates.map((t) => ({
            doctorId: doctor.id,
            dayOfWeek: t.dayOfWeek,
            startTime: timeUTC(t.start),
            endTime: timeUTC(t.end),
            slotMinutes: 30,
            isActive: true,
        })),
    });

    return { user, doctor };
}

async function upsertPatient({ fullName, email, phone, passwordHash }) {
    const user = await prisma.user.upsert({
        where: { email },
        update: {
            fullName,
            phone,
            role: "PATIENT",
            status: "ACTIVE",
        },
        create: {
            fullName,
            email,
            passwordHash,
            phone,
            role: "PATIENT",
            status: "ACTIVE",
        },
    });

    let profile = await prisma.patientProfile.findFirst({ where: { userId: user.id } });
    if (!profile) {
        const year = randInt(1985, 2007);
        const month = randInt(1, 12);
        const day = randInt(1, 28);

        profile = await prisma.patientProfile.create({
            data: {
                userId: user.id,
                dob: new Date(
                    `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                ),
                gender: pickOne(["MALE", "FEMALE", "OTHER"]),
                address: "Hà Nội",
                insuranceCode: `BHYT-${randInt(100000, 999999)}`,
                note: null, // ✅ bỏ "Seed data"
            },
        });
    }

    return { user, profile };
}

async function rebuildMedicalRecordTotals(medicalRecordId) {
    const lines = await prisma.medicalRecordService.findMany({
        where: { medicalRecordId },
        select: { lineTotal: true },
    });

    let total = 0;
    for (const l of lines) total += Number(l.lineTotal);

    await prisma.medicalRecord.update({
        where: { id: medicalRecordId },
        data: { totalAmount: total.toFixed(2) },
    });

    return total;
}

async function ensureMedicalRecordServicesAndPayments({
    medicalRecordId,
    patientProfileId,
    doctorId,
    availableServices,
}) {
    // 1) Add 1-3 services
    const doctor = await prisma.doctor.findUnique({
        where: { id: doctorId },
        select: { specialtyId: true },
    });

    const poolBySpec = doctor?.specialtyId
        ? availableServices.filter((s) => s.specialtyId === doctor.specialtyId)
        : [];

    const pool = poolBySpec.length >= 2 ? poolBySpec : availableServices;

    const pickCount = randInt(1, Math.min(3, pool.length));
    const picked = shuffle(pool).slice(0, pickCount);

    for (const s of picked) {
        const quantity = randInt(1, 2);
        const unitPrice = Number(s.price);
        const lineTotal = unitPrice * quantity;

        await prisma.medicalRecordService.upsert({
            where: {
                medicalRecordId_serviceId: {
                    medicalRecordId,
                    serviceId: s.id,
                },
            },
            update: {
                quantity,
                unitPrice: unitPrice.toFixed(2),
                lineTotal: lineTotal.toFixed(2),
                note: null, // ✅ bỏ note seed
            },
            create: {
                medicalRecordId,
                serviceId: s.id,
                quantity,
                unitPrice: unitPrice.toFixed(2),
                lineTotal: lineTotal.toFixed(2),
                note: null, // ✅
            },
        });
    }

    // 2) Rebuild totalAmount
    const totalAmount = await rebuildMedicalRecordTotals(medicalRecordId);

    // 3) Create 0-2 payments (mix SUCCESS + PENDING), paidAmount only increments when SUCCESS
    const paymentCount = randInt(0, 2);

    const record = await prisma.medicalRecord.findUnique({
        where: { id: medicalRecordId },
        select: { paidAmount: true, totalAmount: true },
    });

    let paidNow = Number(record?.paidAmount ?? 0);
    const totalNow = Number(record?.totalAmount ?? totalAmount);

    for (let i = 0; i < paymentCount; i++) {
        const remaining = totalNow - paidNow;
        if (remaining <= 0) break;

        let amount = Math.floor((remaining * (randInt(30, 80) / 100)) / 1000) * 1000;
        if (amount <= 0) amount = Math.min(remaining, 50000);
        if (amount > remaining) amount = remaining;

        const status = Math.random() < 0.35 ? "PENDING" : "SUCCESS"; // ✅ thêm pending

        if (status === "SUCCESS") {
            await prisma.$transaction([
                prisma.payment.create({
                    data: {
                        medicalRecordId,
                        patientProfileId,
                        amount: Number(amount).toFixed(2),
                        method: pickOne(["CASH", "TRANSFER", "CARD", "E_WALLET", "OTHER"]),
                        status,
                        note: null, // ✅ bỏ note seed
                        providerRef: Math.random() < 0.5 ? `SEED-${randInt(100000, 999999)}` : null,
                    },
                }),
                prisma.medicalRecord.update({
                    where: { id: medicalRecordId },
                    data: {
                        paidAmount: { increment: Number(amount).toFixed(2) },
                    },
                }),
            ]);

            paidNow += Number(amount);
        } else {
            // PENDING: tạo payment nhưng KHÔNG increment paidAmount
            await prisma.payment.create({
                data: {
                    medicalRecordId,
                    patientProfileId,
                    amount: Number(amount).toFixed(2),
                    method: pickOne(["CASH", "TRANSFER", "CARD", "E_WALLET", "OTHER"]),
                    status,
                    note: null, // ✅
                    providerRef: Math.random() < 0.5 ? `SEED-${randInt(100000, 999999)}` : null,
                },
            });
        }
    }
}

async function main() {
    console.log("🚀 Seeding Anna Hospital...");

    // =========================
    // 1) ADMIN
    // =========================
    const adminPass = await bcrypt.hash("1312005", 10);

    const admin = await prisma.user.upsert({
        where: { email: "kiriaanh@gmail.com" },
        update: {
            fullName: "Nguyễn Ngọc Ánh",
            phone: "0900000000",
            role: "ADMIN",
            status: "ACTIVE",
        },
        create: {
            fullName: "Nguyễn Ngọc Ánh",
            email: "kiriaanh@gmail.com",
            passwordHash: adminPass,
            phone: "0900000000",
            role: "ADMIN",
            status: "ACTIVE",
        },
    });

    console.log("✅ Admin:", admin.email);

    // =========================
    // 2) CLINIC
    // =========================
    const clinic = await prisma.clinic.upsert({
        where: { id: 1 },
        update: {
            name: "Anna Hospital",
            address: "123 Nguyễn Trãi, Hà Nội",
            phone: "0901234567",
            description: "Bệnh viện Anna Hospital - chăm sóc sức khỏe toàn diện theo mô hình đa khoa.",
        },
        create: {
            name: "Anna Hospital",
            address: "123 Nguyễn Trãi, Hà Nội",
            phone: "0901234567",
            description: "Bệnh viện Anna Hospital - chăm sóc sức khỏe toàn diện theo mô hình đa khoa.",
        },
    });

    console.log("✅ Hospital:", clinic.name);

    // =========================
    // 3) SPECIALTIES
    // =========================
    const specialtiesSeed = [
        { name: "Tim mạch", description: "Khám và điều trị các bệnh lý tim mạch." },
        { name: "Nhi khoa", description: "Khám và điều trị bệnh cho trẻ em." },
        { name: "Da liễu", description: "Điều trị các vấn đề về da, mụn, nám, sẹo." },
        { name: "Tai Mũi Họng", description: "Khám và điều trị các bệnh về tai, mũi, họng." },
        { name: "Nội tổng hợp", description: "Khám và điều trị các bệnh nội khoa thường gặp." },
    ];

    const specialties = [];
    for (const s of specialtiesSeed) {
        const existed = await prisma.specialty.findFirst({ where: { name: s.name } });
        if (existed) specialties.push(existed);
        else specialties.push(await prisma.specialty.create({ data: s }));
    }

    const specTimMach = specialties.find((s) => s.name === "Tim mạch");
    const specNoiTongHop = specialties.find((s) => s.name === "Nội tổng hợp");
    const specDaLieu = specialties.find((s) => s.name === "Da liễu");
    const specNhiKhoa = specialties.find((s) => s.name === "Nhi khoa");
    const specTMH = specialties.find((s) => s.name === "Tai Mũi Họng");

    console.log("✅ Specialties:", specialties.map((s) => s.name).join(", "));

    // =========================
    // 4) DOCTORS
    // =========================
    const doctorsSeed = [
        {
            fullName: "Nguyễn Văn Khoa",
            email: "khoa.nguyen@annahospital.com",
            phone: "0911223344",
            plainPassword: "Doctor@123",
            specialtyId: specTimMach?.id ?? null,
            degree: "PHD",
            bio: "Bác sĩ tim mạch với hơn 10 năm kinh nghiệm điều trị suy tim và tăng huyết áp.",
            experienceYears: 10,
        },
        {
            fullName: "Phạm Đức Long",
            email: "long.pham@annahospital.com",
            phone: "0911002200",
            plainPassword: "Doctor@123",
            specialtyId: specTimMach?.id ?? null,
            degree: "CKII",
            bio: "Chuyên theo dõi tăng huyết áp và rối loạn nhịp tim.",
            experienceYears: 8,
        },
        {
            fullName: "Trần Thị Mai",
            email: "mai.tran@annahospital.com",
            phone: "0933445566",
            plainPassword: "Doctor@123",
            specialtyId: specNoiTongHop?.id ?? null,
            degree: "MS",
            bio: "Bác sĩ nội tổng hợp, chuyên điều trị các bệnh lý mãn tính.",
            experienceYears: 7,
        },
        {
            fullName: "Lê Quang Huy",
            email: "huy.le@annahospital.com",
            phone: "0909111222",
            plainPassword: "Doctor@123",
            specialtyId: specNoiTongHop?.id ?? null,
            degree: "BS",
            bio: "Khám nội tổng quát và quản lý bệnh lý chuyển hóa.",
            experienceYears: 5,
        },
        {
            fullName: "Hoàng Lan Chi",
            email: "chi.hoang@annahospital.com",
            phone: "0944552211",
            plainPassword: "Doctor@123",
            specialtyId: specDaLieu?.id ?? null,
            degree: "BS",
            bio: "Bác sĩ da liễu, chuyên điều trị mụn, nám, sẹo và trẻ hóa da.",
            experienceYears: 6,
        },
        {
            fullName: "Vũ Thu Trang",
            email: "trang.vu@annahospital.com",
            phone: "0977889900",
            plainPassword: "Doctor@123",
            specialtyId: specDaLieu?.id ?? null,
            degree: "ASSOC_PROF",
            bio: "Chuyên tư vấn chăm sóc da và điều trị viêm da cơ địa.",
            experienceYears: 4,
        },
        {
            fullName: "Đặng Thị Hạnh",
            email: "hanh.dang@annahospital.com",
            phone: "0966221100",
            plainPassword: "Doctor@123",
            specialtyId: specNhiKhoa?.id ?? null,
            degree: "CKI",
            bio: "Bác sĩ nhi khoa, theo dõi sức khỏe và dinh dưỡng trẻ em.",
            experienceYears: 9,
        },
        {
            fullName: "Ngô Minh Tuấn",
            email: "tuan.ngo@annahospital.com",
            phone: "0988332211",
            plainPassword: "Doctor@123",
            specialtyId: specTMH?.id ?? null,
            degree: "CKI",
            bio: "Khám và điều trị viêm xoang, viêm họng, tai giữa.",
            experienceYears: 6,
        },
    ];

    for (const d of doctorsSeed) {
        await upsertDoctor({
            ...d,
            clinicId: clinic.id,
        });
    }

    const allDoctors = await prisma.doctor.findMany();
    console.log("✅ Doctors:", allDoctors.length);

    // =========================
    // 5) SERVICES
    // =========================
    const servicesSeed = [
        { name: "Khám tim mạch tổng quát", specialtyId: specTimMach?.id ?? null, price: "300000", description: "Đánh giá tổng quát tim mạch." },
        { name: "Siêu âm tim", specialtyId: specTimMach?.id ?? null, price: "450000", description: "Siêu âm Doppler tim." },
        { name: "Điện tim (ECG)", specialtyId: specTimMach?.id ?? null, price: "150000", description: "Ghi điện tim cơ bản." },

        { name: "Khám nội tổng hợp", specialtyId: specNoiTongHop?.id ?? null, price: "250000", description: "Khám nội khoa tổng quát." },
        { name: "Tư vấn dinh dưỡng", specialtyId: specNoiTongHop?.id ?? null, price: "200000", description: "Tư vấn chế độ ăn và lối sống." },

        { name: "Khám da liễu", specialtyId: specDaLieu?.id ?? null, price: "280000", description: "Khám và tư vấn điều trị da liễu." },
        { name: "Điều trị mụn cơ bản", specialtyId: specDaLieu?.id ?? null, price: "350000", description: "Liệu trình chăm sóc và điều trị mụn." },

        { name: "Khám nhi tổng quát", specialtyId: specNhiKhoa?.id ?? null, price: "220000", description: "Khám sức khỏe tổng quát cho trẻ." },

        { name: "Khám Tai Mũi Họng", specialtyId: specTMH?.id ?? null, price: "240000", description: "Khám viêm họng, viêm xoang, tai." },
    ];

    for (const s of servicesSeed) {
        const existed = await prisma.service.findFirst({ where: { name: s.name } });
        if (existed) continue;

        await prisma.service.create({
            data: {
                name: s.name,
                specialtyId: s.specialtyId,
                price: s.price,
                description: s.description,
                isActive: true,
            },
        });
    }

    const allServices = await prisma.service.findMany({
        select: { id: true, price: true, specialtyId: true, name: true },
    });

    console.log("✅ Services:", allServices.length);

    // =========================
    // 6) PATIENTS + DEPENDENTS
    // =========================
    const patientPassHash = await bcrypt.hash("Patient@123", 10);

    const patientNames = [
        "Nguyễn Minh Anh",
        "Trần Đức Minh",
        "Phạm Thu Hà",
        "Lê Hoàng Nam",
        "Vũ Quỳnh Mai",
        "Đặng Gia Bảo",
        "Hoàng Ngọc Linh",
        "Bùi Anh Tuấn",
        "Ngô Thùy Dương",
        "Đỗ Khánh An",
        "Nguyễn Tuệ Nhi",
        "Trần Quốc Bảo",
        "Phạm Hải Yến",
        "Lê Thanh Tùng",
        "Vũ Minh Châu",
        "Đặng Đức Anh",
        "Hoàng Gia Hân",
        "Bùi Thu Trang",
        "Ngô Minh Khôi",
        "Đỗ Ngọc Bích",
    ];

    const createdPatients = [];
    for (let i = 0; i < patientNames.length; i++) {
        const created = await upsertPatient({
            fullName: patientNames[i],
            email: `patient${String(i + 1).padStart(2, "0")}@annahospital.com`,
            phone: `09${randInt(10000000, 99999999)}`,
            passwordHash: patientPassHash,
        });

        createdPatients.push(created);

        // 0-2 dependents
        const depCount = randInt(0, 2);
        for (let j = 0; j < depCount; j++) {
            const depName = `Người phụ thuộc ${j + 1} - ${created.user.fullName}`;
            const existed = await prisma.dependent.findFirst({
                where: { patientId: created.profile.id, fullName: depName },
            });

            if (!existed) {
                await prisma.dependent.create({
                    data: {
                        patientId: created.profile.id,
                        fullName: depName,
                        dob: new Date(
                            `${randInt(2010, 2021)}-${String(randInt(1, 12)).padStart(2, "0")}-${String(randInt(1, 28)).padStart(2, "0")}`
                        ),
                        gender: pickOne(["MALE", "FEMALE", "OTHER"]),
                        relationship: pickOne(["Con", "Bố", "Mẹ", "Vợ", "Chồng", "Người thân"]),
                        note: null, // ✅ bỏ note seed
                    },
                });
            }
        }
    }

    console.log("✅ Patients:", createdPatients.length);

    // =========================
    // 7) APPOINTMENTS + MEDICAL RECORD + FEEDBACK + SERVICES + PAYMENTS
    // =========================
    const allDependents = await prisma.dependent.findMany();

    const pastStatuses = [
        "PENDING",
        "CONFIRMED",
        "COMPLETED",
        "NO_SHOW",
        "CANCELLED_BY_PATIENT",
        "CANCELLED_BY_DOCTOR",
    ];

    const futureStatuses = [
        "PENDING",
        "CONFIRMED",
        "CANCELLED_BY_PATIENT",
        "CANCELLED_BY_DOCTOR",
        // ✅ cố tình không có COMPLETED / NO_SHOW cho lịch tương lai
    ];

    const hourOptions = [8, 9, 10, 11, 13, 14, 15, 16];

    // cache: `${patientProfileId}:${doctorId}` -> medicalRecordId
    const recordCache = new Map();

    for (const p of createdPatients) {
        const apptCount = randInt(3, 6);
        const patientDeps = allDependents.filter((d) => d.patientId === p.profile.id);

        for (let k = 0; k < apptCount; k++) {
            const doctor = pickOne(allDoctors);

            const useDependent = patientDeps.length > 0 && Math.random() < 0.3;
            const dependent = useDependent ? pickOne(patientDeps) : null;

            const dayOffset = randInt(-20, 20);
            const scheduledAt = setTime(addDays(new Date(), dayOffset), pickOne(hourOptions), 0);

            const statusPool = isFuture(scheduledAt) ? futureStatuses : pastStatuses;
            const status = pickOne(statusPool);

            const appointment = await prisma.appointment.create({
                data: {
                    patientProfileId: p.profile.id,
                    dependentId: dependent?.id ?? null,
                    doctorId: doctor.id,
                    clinicId: clinic.id,
                    scheduledAt,
                    status,
                    durationMinutes: pickOne([60, 90]),
                    reason: pickOne([
                        "Đau đầu, mệt mỏi",
                        "Ho, sốt nhẹ",
                        "Khó ngủ, căng thẳng",
                        "Đau dạ dày",
                        "Dị ứng da, ngứa",
                        "Khám định kỳ",
                    ]),
                    cancelReason:
                        status === "CANCELLED_BY_PATIENT" || status === "CANCELLED_BY_DOCTOR"
                            ? "Hủy lịch"
                            : null,
                    medicalRecordId: null,
                },
            });

            // ✅ chỉ tạo medical record khi: status COMPLETED và lịch không phải tương lai
            if (status === "COMPLETED" && !isFuture(scheduledAt)) {
                const cacheKey = `${p.profile.id}:${doctor.id}`;
                let medicalRecordId = recordCache.get(cacheKey);

                if (!medicalRecordId) {
                    const record = await prisma.medicalRecord.create({
                        data: {
                            patientProfileId: p.profile.id,
                            doctorId: doctor.id,
                            diagnosis: pickOne([
                                "Viêm họng",
                                "Rối loạn tiêu hóa",
                                "Tăng huyết áp nhẹ",
                                "Viêm da cơ địa",
                                "Cảm cúm",
                                "Thiếu ngủ, stress",
                            ]),
                            treatmentPlan: pickOne([
                                "Uống thuốc theo đơn + nghỉ ngơi",
                                "Theo dõi thêm 7 ngày, tái khám nếu nặng hơn",
                                "Điều chỉnh chế độ ăn + luyện tập nhẹ",
                                "Bôi thuốc theo chỉ định + dưỡng ẩm",
                            ]),
                            note: null, // ✅ bỏ note seed
                            followupDate: addDays(new Date(), randInt(7, 30)),
                            totalAmount: "0.00",
                            paidAmount: "0.00",
                        },
                    });

                    medicalRecordId = record.id;
                    recordCache.set(cacheKey, medicalRecordId);
                } else {
                    await prisma.medicalRecord.update({
                        where: { id: medicalRecordId },
                        data: {
                            diagnosis: pickOne([
                                "Viêm họng",
                                "Rối loạn tiêu hóa",
                                "Tăng huyết áp nhẹ",
                                "Viêm da cơ địa",
                                "Cảm cúm",
                                "Thiếu ngủ, stress",
                            ]),
                            treatmentPlan: pickOne([
                                "Uống thuốc theo đơn + nghỉ ngơi",
                                "Theo dõi thêm 7 ngày, tái khám nếu nặng hơn",
                                "Điều chỉnh chế độ ăn + luyện tập nhẹ",
                                "Bôi thuốc theo chỉ định + dưỡng ẩm",
                            ]),
                            note: null, // ✅
                            followupDate: addDays(new Date(), randInt(7, 30)),
                        },
                    });
                }

                await prisma.appointment.update({
                    where: { id: appointment.id },
                    data: { medicalRecordId },
                });

                // Add services + totals + payments for this medicalRecord
                await ensureMedicalRecordServicesAndPayments({
                    medicalRecordId,
                    patientProfileId: p.profile.id,
                    doctorId: doctor.id,
                    availableServices: allServices,
                });

                // 60% feedback
                if (Math.random() < 0.6) {
                    await prisma.feedback.upsert({
                        where: { appointmentId: appointment.id },
                        update: {
                            rating: randInt(3, 5),
                            comment: pickOne([
                                "Bác sĩ tư vấn kỹ, dễ hiểu.",
                                "Thái độ tốt, khám nhanh gọn.",
                                "Hài lòng với dịch vụ.",
                                "Cần chờ hơi lâu nhưng ổn.",
                            ]),
                        },
                        create: {
                            appointmentId: appointment.id,
                            patientProfileId: p.profile.id,
                            doctorId: doctor.id,
                            rating: randInt(3, 5),
                            comment: pickOne([
                                "Bác sĩ tư vấn kỹ, dễ hiểu.",
                                "Thái độ tốt, khám nhanh gọn.",
                                "Hài lòng với dịch vụ.",
                                "Cần chờ hơi lâu nhưng ổn.",
                            ]),
                        },
                    });
                }
            }
        }
    }

    console.log("✅ Appointments + medicalRecords + services + payments + feedbacks seeded.");
    // =========================
    // 7.5) EXTRA PAYMENTS FOR ALL MEDICAL RECORDS (SUCCESS + PENDING)
    // =========================
    console.log("💰 Adding extra payments for ALL medical records...");

    const medicalRecords = await prisma.medicalRecord.findMany({
        select: {
            id: true,
            patientProfileId: true,
            totalAmount: true,
            paidAmount: true,
        },
    });

    for (const mr of medicalRecords) {
        const total = Number(mr.totalAmount ?? 0);
        let paid = Number(mr.paidAmount ?? 0);

        if (total <= 0) continue;

        // mỗi bệnh án được thêm 2–8 payment (tuỳ bạn tăng/giảm)
        const extraCount = randInt(2, 8);

        for (let i = 0; i < extraCount; i++) {
            const remaining = total - paid;

            // nếu đã trả đủ -> chỉ tạo PENDING (cho dữ liệu đa dạng), không tạo SUCCESS nữa
            const forcePending = remaining <= 0;

            // tiền: nếu còn nợ thì lấy 10%–35% remaining; nếu đã đủ thì random nhỏ
            let amountRaw = forcePending
                ? randInt(50000, 300000)
                : remaining * (randInt(10, 35) / 100);

            // làm tròn 1,000
            let amount = Math.floor(amountRaw / 1000) * 1000;
            if (amount <= 0) amount = 50000;

            // SUCCESS không được vượt remaining
            if (!forcePending && amount > remaining) amount = remaining;

            // tỉ lệ pending ~ 50% (muốn pending nhiều hơn tăng lên 0.6-0.7)
            const status = forcePending ? "PENDING" : Math.random() < 0.5 ? "PENDING" : "SUCCESS";

            if (status === "SUCCESS") {
                await prisma.$transaction([
                    prisma.payment.create({
                        data: {
                            medicalRecordId: mr.id,
                            patientProfileId: mr.patientProfileId,
                            amount: Number(amount).toFixed(2),
                            method: pickOne(["CASH", "TRANSFER", "CARD", "E_WALLET", "OTHER"]),
                            status: "SUCCESS",
                            note: null,
                            providerRef: Math.random() < 0.5 ? `SEED-${randInt(100000, 999999)}` : null,
                        },
                    }),
                    prisma.medicalRecord.update({
                        where: { id: mr.id },
                        data: {
                            paidAmount: { increment: Number(amount).toFixed(2) },
                        },
                    }),
                ]);

                paid += Number(amount);
            } else {
                await prisma.payment.create({
                    data: {
                        medicalRecordId: mr.id,
                        patientProfileId: mr.patientProfileId,
                        amount: Number(amount).toFixed(2),
                        method: pickOne(["CASH", "TRANSFER", "CARD", "E_WALLET", "OTHER"]),
                        status: "PENDING",
                        note: null,
                        providerRef: Math.random() < 0.5 ? `SEED-${randInt(100000, 999999)}` : null,
                    },
                });
            }
        }
    }

    console.log("✅ Extra payments added for all medical records.");

    // =========================
    // 8) Rebuild Doctor ratings from Feedback
    // =========================
    const doctors = await prisma.doctor.findMany({ select: { id: true } });

    for (const d of doctors) {
        const agg = await prisma.feedback.aggregate({
            where: { doctorId: d.id },
            _avg: { rating: true },
            _count: { rating: true },
        });

        await prisma.doctor.update({
            where: { id: d.id },
            data: {
                avgRating: agg._avg.rating ?? 0,
                ratingCount: agg._count.rating ?? 0,
            },
        });
    }

    console.log("✅ Doctor avgRating & ratingCount rebuilt.");
    console.log("🌱 Done.");
}

main()
    .catch((e) => {
        console.error("❌ Seed error:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
