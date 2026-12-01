import { prisma } from "@/lib/db.js";
import { handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";

export async function GET() {
  try {
    await requireRole("ADMIN");
    const logs = await prisma.adminActionLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        admin: { select: { id: true, name: true, email: true } },
      },
    });
    return ok({ logs });
  } catch (err) {
    return handleApiError(err, "Failed to load audit logs.");
  }
}
