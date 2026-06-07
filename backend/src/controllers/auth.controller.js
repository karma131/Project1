import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { OAuth2Client } from "google-auth-library";
import { PrismaClient } from "../../generated/prisma/index.js";

const prisma = new PrismaClient();
dotenv.config();

const googleClient = new OAuth2Client();

async function buildAuthResponse(user) {
  const role = String(user.role || "").toUpperCase();
  let doctorId = null;
  let patientProfileId = null;

  if (role === "DOCTOR") {
    const doctor = await prisma.doctor.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    doctorId = doctor?.id ?? null;
  }

  if (role === "PATIENT") {
    const profile = await prisma.patientProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    patientProfileId = profile?.id ?? null;
  }

  const payload = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    avatar: user.avatar,
    avatarUrl: user.avatar,
    role: user.role,
    doctorId,
    patientProfileId,
  };

  const access_token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

  return { access_token, user: payload };
}

/**
 * POST /api/register
 */
export async function register(req, res) {
  try {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "Thieu thong tin" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return res.status(400).json({ message: "Email da ton tai" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        fullName: fullName.trim(),
        email: normalizedEmail,
        passwordHash,
        role: "PATIENT",
        patientProfile: {
          create: {},
        },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        avatar: true,
        role: true,
        createdAt: true,
      },
    });

    return res.status(201).json({ message: "Dang ky thanh cong", user });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ message: "Loi server" });
  }
}

/**
 * POST /api/login
 */
export async function login(req, res) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user?.passwordHash) {
      return res.status(400).json({ message: "Sai email hoac mat khau" });
    }

    const passwordMatches = await bcrypt.compare(password || "", user.passwordHash);
    if (!passwordMatches) {
      return res.status(400).json({ message: "Sai email hoac mat khau" });
    }
    if (user.status !== "ACTIVE") {
      return res.status(403).json({ message: "Tai khoan da bi vo hieu hoa" });
    }

    return res.json(await buildAuthResponse(user));
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Loi server" });
  }
}

/**
 * POST /api/auth/google
 */
export async function googleLogin(req, res) {
  try {
    const credential = req.body?.credential;
    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!credential) {
      return res.status(400).json({ message: "Thieu Google credential" });
    }
    if (!clientId) {
      return res.status(503).json({ message: "Google login chua duoc cau hinh" });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    const googleUser = ticket.getPayload();

    if (!googleUser?.sub || !googleUser.email || !googleUser.email_verified) {
      return res.status(401).json({ message: "Tai khoan Google khong hop le" });
    }

    const email = googleUser.email.trim().toLowerCase();
    const [googleIdUser, emailUser] = await Promise.all([
      prisma.user.findUnique({ where: { googleId: googleUser.sub } }),
      prisma.user.findUnique({ where: { email } }),
    ]);

    if (googleIdUser && emailUser && googleIdUser.id !== emailUser.id) {
      return res.status(409).json({
        message: "Tai khoan Google va email dang thuoc hai tai khoan khac nhau",
      });
    }

    let user = googleIdUser || emailUser;
    if (user?.googleId && user.googleId !== googleUser.sub) {
      return res.status(409).json({
        message: "Email da lien ket voi tai khoan Google khac",
      });
    }

    if (user) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: googleUser.sub,
          avatar: user.avatar || googleUser.picture || null,
        },
      });

      if (user.role === "PATIENT") {
        await prisma.patientProfile.upsert({
          where: { userId: user.id },
          update: {},
          create: { userId: user.id },
        });
      }
    } else {
      user = await prisma.user.create({
        data: {
          email,
          fullName: googleUser.name || email.split("@")[0],
          googleId: googleUser.sub,
          avatar: googleUser.picture || null,
          role: "PATIENT",
          patientProfile: {
            create: {},
          },
        },
      });
    }

    if (user.status !== "ACTIVE") {
      return res.status(403).json({ message: "Tai khoan da bi vo hieu hoa" });
    }

    return res.json(await buildAuthResponse(user));
  } catch (err) {
    console.error("Google login error:", err);
    return res.status(401).json({ message: "Khong the xac thuc voi Google" });
  }
}
