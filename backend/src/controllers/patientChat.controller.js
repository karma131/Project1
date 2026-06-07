import OpenAI from "openai";
import { PrismaClient } from "../../generated/prisma/index.js";

const prisma = new PrismaClient();
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
 });

function getUserId(req) {
  return req.user?.userId ?? req.user?.id ?? null;
}

function parseAiJson(outputText) {
  const raw = String(outputText || "").trim();
  if (!raw) return {};

  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced?.[1] || raw).trim();

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new SyntaxError("AI response is not valid JSON");
  }
}

export async function suggestDoctorAI(req, res) {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const message = String(req.body?.message || "").trim();
    if (!message) return res.status(400).json({ message: "Thiếu message" });

    // 1) lấy danh sách chuyên khoa từ DB để AI chọn đúng trong số này
    const specialties = await prisma.specialty.findMany({
      select: { id: true, name: true },
      orderBy: { id: "asc" },
    });

    if (!specialties.length) {
      return res.status(400).json({ message: "Chưa có specialty trong DB" });
    }

    // 2) gọi AI để chọn specialtyId + viết reply ngắn
    const schema = {
      name: "doctor_suggestion",
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          specialtyId: { type: ["integer", "null"] },
          confidence: { type: "number", minimum: 0, maximum: 1 },
          reply: { type: "string" },
          followUpQuestions: {
            type: "array",
            items: { type: "string" },
            maxItems: 3,
          },
        },
        required: ["specialtyId", "confidence", "reply", "followUpQuestions"],
      },
    };

    const prompt = `
Bạn là chatbot điều hướng khám bệnh trong bệnh viện.
Nhiệm vụ: từ tin nhắn bệnh nhân, chọn "specialtyId" phù hợp NHẤT trong danh sách cung cấp.
- Nếu không đủ thông tin, trả specialtyId=null và hỏi tối đa 3 câu hỏi ngắn.
- Không chẩn đoán chắc chắn, chỉ gợi ý chuyên khoa và mức độ khẩn cấp.
- Nếu có dấu hiệu nguy hiểm (khó thở, sưng môi/lưỡi, đau ngực dữ dội, ngất), reply phải nhắc đi cấp cứu.

Danh sách chuyên khoa (id - name):
${specialties.map((s) => `${s.id} - ${s.name}`).join("\n")}

Tin nhắn bệnh nhân: """${message}"""
`.trim();

    const ai = await openai.responses.create({
        model: "gpt-5.4-mini",
        input: prompt,
        text: {
            format: {
            type: "json_schema",
            name: "doctor_suggestion", 
            schema: {
                type: "object",
                additionalProperties: false,
                properties: {
                specialtyId: { type: ["integer", "null"] },
                confidence: { type: "number", minimum: 0, maximum: 1 },
                reply: { type: "string" },
                followUpQuestions: {
                    type: "array",
                    items: { type: "string" },
                    maxItems: 3,
                },
                },
                required: ["specialtyId", "confidence", "reply", "followUpQuestions"],
            },
            },
        },
        });

    const parsed = parseAiJson(ai.output_text);

    const specialtyId =
      typeof parsed.specialtyId === "number" ? parsed.specialtyId : null;

    // 3) query bác sĩ theo specialtyId 
    const doctors = await prisma.doctor.findMany({
      where: specialtyId ? { specialtyId } : {},
      take: 6,
      orderBy: [{ avgRating: "desc" }, { ratingCount: "desc" }, { experienceYears: "desc" }],
      include: {
        user: { select: { fullName: true, phone: true } },
        specialty: { select: { name: true } },
      },
    });

    const mapped = doctors.map((d) => {
        const avg = d.avgRating == null ? 0 : Number.parseFloat(String(d.avgRating));
        return {
            id: d.id,
            fullName: d.user?.fullName,
            phone: d.user?.phone,
            specialty: d.specialty?.name || null,
            avgRating: Number.isFinite(avg) ? avg : 0,
            ratingCount: d.ratingCount ?? 0,
            experienceYears: d.experienceYears ?? null,
        };
        });

    // 4) lưu AiChatSession 
    const patientProfile = await prisma.patientProfile.findUnique({
      where: { userId: Number(userId) },
      select: { id: true },
    });

    const session = patientProfile
      ? await prisma.aiChatSession.create({
          data: {
            patientProfileId: patientProfile.id,
            suggestedSpecialtyId: specialtyId,
            suggestedDoctorId: mapped[0]?.id ?? null,
          },
          select: { id: true, startedAt: true },
        })
      : null;

    return res.json({
      data: {
        sessionId: session?.id ?? null,
        specialtyId,
        confidence: parsed.confidence,
        reply: parsed.reply,
        followUpQuestions: Array.isArray(parsed.followUpQuestions) ? parsed.followUpQuestions : [],
        doctors: mapped,
      },
    });
  } catch (err) {
    console.error("suggestDoctorAI error:", err);
    return res.status(500).json({ message: "Lỗi server" });
  }
}
