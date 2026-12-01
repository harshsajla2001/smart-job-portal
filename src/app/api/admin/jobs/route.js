import { prisma } from "@/lib/db.js";
import { handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";

export async function GET(request) {
  try {
    await requireRole("ADMIN");
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const status = searchParams.get("status") || "ALL";

    const where = {};
    if (status !== "ALL") where.status = status;
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { company: { name: { contains: q } } },
        { location: { contains: q } },
      ];
    }

    const jobs = await prisma.job.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        company: { select: { id: true, name: true, slug: true } },
        recruiter: { include: { user: { select: { id: true, name: true, email: true } } } },
        _count: { select: { applications: true } },
      },
    });

    return ok({ jobs });
  } catch (err) {
    return handleApiError(err, "Failed to load jobs for moderation.");
  }
}
