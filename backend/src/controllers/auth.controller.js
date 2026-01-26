import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { PrismaClient } from "../../generated/prisma/index.js";

const prisma = new PrismaClient();
dotenv.config();

/**
 * POST /api/register
 */
export async function register(req, res) {
  try {
    console.log("Register body:", req.body); 

    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "Thiếu thông tin" });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ message: "Email đã tồn tại" });
    }

    const hash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        passwordHash: hash,
        role: "PATIENT",
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return res.status(201).json({ message: "Đăng ký thành công", user });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ message: "Lỗi server" });
  }
}


/**
 * POST /api/login
 */
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: "Sai email hoặc mật khẩu" });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(400).json({ message: "Sai email hoặc mật khẩu" });
    }

    const role = String(user.role || "").toUpperCase();
    let doctorId = null;
    let patientProfileId = null;

    if (role === "DOCTOR") {
      const doctor = await prisma.doctor.findFirst({
        where: { userId: user.id},
        select: { id: true},
      })
      doctorId = doctor?.id ?? null;
    }
    if (role === "PATIENT") {
      const profile = await prisma.patientProfile.findFirst({
        where: { userId: user.id},
        select: { id: true},
      });
      patientProfileId = profile?.id ?? null;
    }
    const payload = {
      id: user.id,
      fullName: user.fullName, 
      email: user.email,
      role: user.role,
      doctorId,
      patientProfileId,
    };

    const access_token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    return res.json({
      access_token,
      user: payload,
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Lỗi server" });
  }
}
