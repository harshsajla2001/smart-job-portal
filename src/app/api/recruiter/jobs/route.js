import { prisma } from "@/lib/db.js";
import { handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { formatJobRecord } from "@/services/jobs/index.js";

export async function GET(request) {
  try {
    const user = await requireRole("RECRUITER");
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "ALL";
    const q = searchParams.get("q")?.trim() || "";

    const where = { recruiterId: user.recruiterProfile.id };
    if (status !== "ALL") where.status = status;
    if (q) {
      where.OR = [{ title: { contains: q } }, { location: { contains: q } }];
    }

    const jobs = await prisma.job.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        company: { select: { id: true, name: true, slug: true } },
        skills: true,
        _count: { select: { applications: true } },
      },
    });

    return ok({ jobs: jobs.map(formatJobRecord) });
  } catch (err) {
    return handleApiError(err, "Failed to fetch recruiter jobs.");
  }
}
