import { PrismaClient } from "../../generated/prisma/index.js";

const prisma = new PrismaClient();
/**
 * GET /api/specialties
 */
export async function getSpecialties(req, res) {
  try {
    const data = await prisma.specialty.findMany();
    return res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server" });
  }
}
