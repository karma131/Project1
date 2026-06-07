import bcrypt from "bcryptjs";
import { PrismaClient } from "../../generated/prisma/index.js";
import { badRequest, notFound, ok, serverError } from "../utils/response.js";

const prisma = new PrismaClient();

function mapStaff(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    avatarUrl: user.avatar,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}

export async function listStaff(req, res) {
  try {
    const keyword = String(req.query.keyword || "").trim();
    const staff = await prisma.user.findMany({
      where: {
        role: { in: ["STAFF", "ACCOUNTANT"] },
        ...(keyword
          ? {
              OR: [
                { fullName: { contains: keyword } },
                { email: { contains: keyword } },
                { phone: { contains: keyword } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    return ok(res, { data: staff.map(mapStaff) });
  } catch (err) {
    return serverError(res, err);
  }
}

export async function createStaff(req, res) {
  try {
    const { fullName, email, password, phone, role } = req.body || {};
    const staffRole = String(role || "STAFF").toUpperCase();

    if (!fullName || !email || !password) {
      return badRequest(res, "fullName, email and password are required");
    }
    if (!["STAFF", "ACCOUNTANT"].includes(staffRole)) {
      return badRequest(res, "role must be STAFF or ACCOUNTANT");
    }

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ message: "Email đã tồn tại" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        fullName: String(fullName).trim(),
        email: String(email).trim(),
        phone: phone ? String(phone).trim() : null,
        passwordHash,
        role: staffRole,
      },
    });

    return res.status(201).json({ message: "Created", data: mapStaff(user) });
  } catch (err) {
    return serverError(res, err);
  }
}

export async function updateStaff(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return badRequest(res, "Invalid staff id");

    const exists = await prisma.user.findUnique({ where: { id } });
    if (!exists || !["STAFF", "ACCOUNTANT"].includes(exists.role)) {
      return notFound(res, "Staff not found");
    }

    const { fullName, phone, status, role } = req.body || {};
    const nextRole = role ? String(role).toUpperCase() : undefined;
    if (nextRole && !["STAFF", "ACCOUNTANT"].includes(nextRole)) {
      return badRequest(res, "role must be STAFF or ACCOUNTANT");
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        fullName: fullName !== undefined ? String(fullName).trim() : undefined,
        phone: phone !== undefined ? (phone ? String(phone).trim() : null) : undefined,
        status: status !== undefined ? status : undefined,
        role: nextRole,
      },
    });

    return ok(res, { data: mapStaff(user) }, "Updated");
  } catch (err) {
    return serverError(res, err);
  }
}
