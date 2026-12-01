import { prisma } from "@/lib/db.js";

export async function createNotification({
  userId,
  title,
  message,
  type = "SYSTEM",
  entityType = null,
  entityId = null,
  actionUrl = null,
  tx = null,
}) {
  const db = tx || prisma;
  return db.notification.create({
    data: {
      userId,
      title,
      message,
      type,
      entityType,
      entityId,
      actionUrl,
    },
  });
}

export async function getUserNotifications(userId, { limit = 20, unreadOnly = false } = {}) {
  const where = { userId };
  if (unreadOnly) where.isRead = false;

  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  return { items, unreadCount };
}
