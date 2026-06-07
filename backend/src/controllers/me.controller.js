import { PrismaClient } from "../../generated/prisma/index.js";
import { uploadImageDataUrl } from "../utils/cloudinary.js";

const prisma = new PrismaClient();

function mapUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    avatarUrl: user.avatar,
    role: user.role,
    status: user.status,
  };
}

export async function getMe(req, res) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: Number(req.user.id) },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        avatar: true,
        role: true,
        status: true,
      },
    });

    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json({ data: mapUser(user) });
  } catch (error) {
    console.error("getMe error:", error);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

export async function updateMyAvatar(req, res) {
  try {
    const { avatarDataUrl } = req.body || {};
    if (!avatarDataUrl) {
      return res.status(400).json({ message: "avatarDataUrl is required" });
    }

    const uploaded = await uploadImageDataUrl(avatarDataUrl, {
      folder: "clinic/avatars",
      publicId: `user_${req.user.id}`,
    });

    const user = await prisma.user.update({
      where: { id: Number(req.user.id) },
      data: { avatar: uploaded.secureUrl },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        avatar: true,
        role: true,
        status: true,
      },
    });

    return res.json({
      message: "Cập nhật avatar thành công",
      data: mapUser(user),
    });
  } catch (error) {
    console.error("updateMyAvatar error:", error);
    return res.status(500).json({ message: error.message || "Lỗi server" });
  }
}
