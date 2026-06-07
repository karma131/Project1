import { PrismaClient } from "../../generated/prisma/index.js";

const prisma = new PrismaClient();

function mapNotification(item) {
  return {
    id: item.id,
    title: item.title,
    message: item.message,
    type: item.type,
    metadata: item.metadata,
    readAt: item.readAt,
    isRead: Boolean(item.readAt),
    createdAt: item.createdAt,
  };
}

export async function listMyNotifications(req, res) {
  try {
    const userId = Number(req.user.id);
    const limit = Math.min(Number(req.query.limit || 20), 50);
    const unreadOnly = String(req.query.unreadOnly || "").toLowerCase() === "true";

    const where = {
      userId,
      ...(unreadOnly ? { readAt: null } : {}),
    };

    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.notification.count({ where: { userId, readAt: null } }),
    ]);

    return res.json({
      data: {
        items: items.map(mapNotification),
        unreadCount,
      },
    });
  } catch (error) {
    console.error("listMyNotifications error:", error);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

export async function markRead(req, res) {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ message: "Invalid notification id" });

    const item = await prisma.notification.findFirst({
      where: { id, userId: Number(req.user.id) },
    });
    if (!item) return res.status(404).json({ message: "Notification not found" });

    const updated = await prisma.notification.update({
      where: { id },
      data: { readAt: item.readAt || new Date() },
    });

    return res.json({ data: mapNotification(updated) });
  } catch (error) {
    console.error("markRead error:", error);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

export async function markAllRead(req, res) {
  try {
    await prisma.notification.updateMany({
      where: { userId: Number(req.user.id), readAt: null },
      data: { readAt: new Date() },
    });

    return res.json({ data: { ok: true } });
  } catch (error) {
    console.error("markAllRead error:", error);
    return res.status(500).json({ message: "Lỗi server" });
  }
}
