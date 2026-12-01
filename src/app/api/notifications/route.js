import { prisma } from "@/lib/db.js";
import { handleApiError, ok } from "@/lib/api-response.js";
import { requireAuth } from "@/lib/permissions.js";
import { getUserNotifications } from "@/services/notifications/index.js";

export async function GET(request) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 20));
    const unreadOnly = searchParams.get("unreadOnly") === "true";

    const data = await getUserNotifications(user.id, { limit, unreadOnly });
    return ok(data);
  } catch (err) {
    return handleApiError(err, "Failed to load notifications.");
  }
}

export async function PATCH() {
  try {
    const user = await requireAuth();
    await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    return ok({ message: "All notifications marked as read." });
  } catch (err) {
    return handleApiError(err, "Failed to update notifications.");
  }
}
