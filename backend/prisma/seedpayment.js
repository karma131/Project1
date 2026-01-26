import "dotenv/config";
import { PrismaClient } from "../generated/prisma/index.js";

// ===== Helpers =====
function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne(arr) {
    return arr[randInt(0, arr.length - 1)];
}

const prisma = new PrismaClient();

async function main() {
    console.log("💰 Seeding EXTRA payments for existing medical records...");

    const medicalRecords = await prisma.medicalRecord.findMany({
        select: {
            id: true,
            patientProfileId: true,
            totalAmount: true,
            paidAmount: true,
        },
    });

    let totalCreated = 0;

    for (const mr of medicalRecords) {
        const total = Number(mr.totalAmount ?? 0);
        let paid = Number(mr.paidAmount ?? 0);

        if (total <= 0) continue;

        // mỗi bệnh án thêm 2–8 payment
        const paymentCount = randInt(2, 8);

        for (let i = 0; i < paymentCount; i++) {
            const remaining = total - paid;

            // nếu đã trả đủ → chỉ tạo PENDING
            const forcePending = remaining <= 0;

            // random tiền
            let rawAmount = forcePending
                ? randInt(50000, 300000)
                : remaining * (randInt(10, 35) / 100);

            let amount = Math.floor(rawAmount / 1000) * 1000;
            if (amount <= 0) amount = 50000;

            if (!forcePending && amount > remaining) amount = remaining;

            const status = forcePending
                ? "PENDING"
                : Math.random() < 0.5
                ? "PENDING"
                : "SUCCESS";

            if (status === "SUCCESS") {
                await prisma.$transaction([
                    prisma.payment.create({
                        data: {
                            medicalRecordId: mr.id,
                            patientProfileId: mr.patientProfileId,
                            amount: amount.toFixed(2),
                            method: pickOne([
                                "CASH",
                                "TRANSFER",
                                "CARD",
                                "E_WALLET",
                                "OTHER",
                            ]),
                            status: "SUCCESS",
                            note: null,
                            providerRef:
                                Math.random() < 0.5
                                    ? `SEED-${randInt(100000, 999999)}`
                                    : null,
                        },
                    }),
                    prisma.medicalRecord.update({
                        where: { id: mr.id },
                        data: {
                            paidAmount: { increment: amount.toFixed(2) },
                        },
                    }),
                ]);

                paid += amount;
            } else {
                await prisma.payment.create({
                    data: {
                        medicalRecordId: mr.id,
                        patientProfileId: mr.patientProfileId,
                        amount: amount.toFixed(2),
                        method: pickOne([
                            "CASH",
                            "TRANSFER",
                            "CARD",
                            "E_WALLET",
                            "OTHER",
                        ]),
                        status: "PENDING",
                        note: null,
                        providerRef:
                            Math.random() < 0.5
                                ? `SEED-${randInt(100000, 999999)}`
                                : null,
                    },
                });
            }

            totalCreated++;
        }
    }

    console.log(`✅ Done. Created ${totalCreated} extra payments.`);
}

main()
    .catch((e) => {
        console.error("❌ Seed extra payments error:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
