import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireAuth } from "@/lib/permissions.js";

export async function PATCH(_request, { params }) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const notif = await prisma.notification.findUnique({ where: { id } });
    if (!notif || notif.userId !== user.id) {
      return fail("Notification not found.", 404);
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    });

    return ok({ notification: updated });
  } catch (err) {
    return handleApiError(err, "Failed to mark notification as read.");
  }
}
