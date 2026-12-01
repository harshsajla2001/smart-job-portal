import { prisma } from "@/lib/db.js";
import { handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";

export async function GET() {
  try {
    await requireRole("ADMIN");

    const [
      totalUsers,
      candidateCount,
      recruiterCount,
      suspendedUsers,
      totalCompanies,
      totalJobs,
      activeJobs,
      closedJobs,
      totalApplications,
      recentUsers,
      recentJobs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "CANDIDATE" } }),
      prisma.user.count({ where: { role: "RECRUITER" } }),
      prisma.user.count({ where: { accountStatus: "SUSPENDED" } }),
      prisma.company.count(),
      prisma.job.count(),
      prisma.job.count({ where: { status: "PUBLISHED" } }),
      prisma.job.count({ where: { status: { in: ["CLOSED", "MODERATED_CLOSED"] } } }),
      prisma.application.count(),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, name: true, email: true, role: true, accountStatus: true, createdAt: true },
      }),
      prisma.job.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { company: { select: { name: true } }, _count: { select: { applications: true } } },
      }),
    ]);

    return ok({
      stats: {
        totalUsers,
        candidateCount,
        recruiterCount,
        suspendedUsers,
        totalCompanies,
        totalJobs,
        activeJobs,
        closedJobs,
        totalApplications,
      },
      recentUsers,
      recentJobs,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load admin overview.");
  }
}
