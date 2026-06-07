import "dotenv/config";
import { PrismaClient } from "../generated/prisma/index.js";

const prisma = new PrismaClient();

// ========= Helpers =========
function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pickOne(arr) {
    return arr[randInt(0, arr.length - 1)];
}
function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = randInt(0, i);
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}
function setTime(date, hh, mm = 0) {
    const d = new Date(date);
    d.setHours(hh, mm, 0, 0);
    return d;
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

async function addServicesToMedicalRecord({ medicalRecordId, doctorId, availableServices }) {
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

        // Nếu schema của bạn có @@unique([medicalRecordId, serviceId]) thì upsert như sau là an toàn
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
                note: null,
            },
            create: {
                medicalRecordId,
                serviceId: s.id,
                quantity,
                unitPrice: unitPrice.toFixed(2),
                lineTotal: lineTotal.toFixed(2),
                note: null,
            },
        });
    }

    return rebuildMedicalRecordTotals(medicalRecordId);
}

async function addPaymentsForMedicalRecord({ medicalRecordId, patientProfileId }) {
    const mr = await prisma.medicalRecord.findUnique({
        where: { id: medicalRecordId },
        select: { totalAmount: true, paidAmount: true },
    });

    const total = Number(mr?.totalAmount ?? 0);
    let paid = Number(mr?.paidAmount ?? 0);

    if (total <= 0) return;

    // 1–4 payments cho mỗi bệnh án hoàn thành
    const payCount = randInt(1, 4);

    for (let i = 0; i < payCount; i++) {
        const remaining = total - paid;
        const forcePending = remaining <= 0;

        let raw = forcePending ? randInt(50000, 300000) : remaining * (randInt(15, 60) / 100);
        let amount = Math.floor(raw / 1000) * 1000;
        if (amount <= 0) amount = 50000;
        if (!forcePending && amount > remaining) amount = remaining;

        // trộn SUCCESS/PENDING (hoàn thành nhưng vẫn có thể còn pending để demo công nợ)
        const status = forcePending ? "PENDING" : Math.random() < 0.35 ? "PENDING" : "SUCCESS";

        if (status === "SUCCESS") {
            await prisma.$transaction([
                prisma.payment.create({
                    data: {
                        medicalRecordId,
                        patientProfileId,
                        amount: Number(amount).toFixed(2),
                        method: pickOne(["CASH", "TRANSFER", "CARD", "E_WALLET", "OTHER"]),
                        status: "SUCCESS",
                        note: null,
                        providerRef: Math.random() < 0.5 ? `SEED-${randInt(100000, 999999)}` : null,
                    },
                }),
                prisma.medicalRecord.update({
                    where: { id: medicalRecordId },
                    data: { paidAmount: { increment: Number(amount).toFixed(2) } },
                }),
            ]);
            paid += Number(amount);
        } else {
            await prisma.payment.create({
                data: {
                    medicalRecordId,
                    patientProfileId,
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

async function main() {
    console.log("📅 Seeding COMPLETED appointments in January...");

    // ====== Config ======
    const YEAR = 2026;       // ✅ đổi nếu muốn 2025
    const MONTH = 0;         // January = 0
    const START_DAY = 1;
    const END_DAY = 20;      // ✅ để chắc chắn là quá khứ so với 21/01/2026
    const hourOptions = [8, 9, 10, 11, 13, 14, 15, 16];

    // Hospital: lấy cơ sở đầu tiên (hoặc đổi logic theo hệ của bạn)
    const clinic = await prisma.clinic.findFirst({ select: { id: true } });
    if (!clinic) throw new Error("No hospital found. Please seed hospital first.");

    const doctors = await prisma.doctor.findMany({ select: { id: true, specialtyId: true } });
    if (!doctors.length) throw new Error("No doctors found. Please seed doctors first.");

    const patients = await prisma.patientProfile.findMany({ select: { id: true } });
    if (!patients.length) throw new Error("No patients found. Please seed patients first.");

    const services = await prisma.service.findMany({
        where: { isActive: true },
        select: { id: true, price: true, specialtyId: true, name: true },
    });
    if (!services.length) throw new Error("No services found. Please seed services first.");

    // Seed tổng số lịch muốn tạo
    // - mỗi bệnh nhân 1–3 lịch completed trong tháng 1
    let createdAppts = 0;
    let createdRecords = 0;

    for (const p of patients) {
        const perPatient = randInt(1, 3);

        for (let i = 0; i < perPatient; i++) {
            const doctor = pickOne(doctors);

            // random ngày trong tháng 1
            const day = randInt(START_DAY, END_DAY);
            const baseDate = new Date(YEAR, MONTH, day);
            const scheduledAt = setTime(baseDate, pickOne(hourOptions), 0);

            // Tạo medical record mới cho từng appointment (dễ demo, không bị “dùng chung”)
            const record = await prisma.medicalRecord.create({
                data: {
                    patientProfileId: p.id,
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
                    note: null,
                    followupDate: new Date(YEAR, MONTH, Math.min(day + randInt(7, 21), 28)),
                    totalAmount: "0.00",
                    paidAmount: "0.00",
                },
            });
            createdRecords++;

            // Appointment COMPLETED
            const appt = await prisma.appointment.create({
                data: {
                    patientProfileId: p.id,
                    dependentId: null,
                    doctorId: doctor.id,
                    clinicId: clinic.id,
                    scheduledAt,
                    status: "COMPLETED",
                    durationMinutes: pickOne([60, 90]),
                    reason: pickOne([
                        "Đau đầu, mệt mỏi",
                        "Ho, sốt nhẹ",
                        "Khó ngủ, căng thẳng",
                        "Đau dạ dày",
                        "Dị ứng da, ngứa",
                        "Khám định kỳ",
                    ]),
                    cancelReason: null,
                    medicalRecordId: record.id,
                },
            });
            createdAppts++;

            // add services -> totals
            await addServicesToMedicalRecord({
                medicalRecordId: record.id,
                doctorId: doctor.id,
                availableServices: services,
            });

            // add payments success/pending
            await addPaymentsForMedicalRecord({
                medicalRecordId: record.id,
                patientProfileId: p.id,
            });

            // feedback 60% (tùy bạn bỏ)
            if (Math.random() < 0.6) {
                await prisma.feedback.upsert({
                    where: { appointmentId: appt.id },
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
                        appointmentId: appt.id,
                        patientProfileId: p.id,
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

    console.log(`✅ Created ${createdAppts} COMPLETED appointments in Jan ${YEAR}.`);
    console.log(`✅ Created ${createdRecords} medical records for those appointments.`);

    // Rebuild doctor ratings
    const docIds = await prisma.doctor.findMany({ select: { id: true } });
    for (const d of docIds) {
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
        console.error("❌ Seed Jan completed appointments error:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
