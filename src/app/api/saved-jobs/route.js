import { prisma } from "@/lib/db.js";
import { created, fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { formatJobRecord } from "@/services/jobs/index.js";
import { createNotification } from "@/services/notifications/index.js";

export async function GET() {
  try {
    const user = await requireRole("CANDIDATE");
    const saved = await prisma.savedJob.findMany({
      where: { candidateId: user.candidateProfile.id },
      orderBy: { createdAt: "desc" },
      include: {
        job: {
          include: {
            company: { select: { id: true, name: true, slug: true, logoUrl: true, location: true } },
            skills: true,
            _count: { select: { applications: true } },
          },
        },
      },
    });

    return ok({
      savedJobs: saved.map((s) => ({
        id: s.id,
        savedAt: s.createdAt,
        job: formatJobRecord(s.job),
      })),
    });
  } catch (err) {
    return handleApiError(err, "Failed to fetch saved jobs.");
  }
}

export async function POST(request) {
  try {
    const user = await requireRole("CANDIDATE");
    const { jobId } = await request.json();
    if (!jobId) return fail("jobId is required.", 400);

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: { id: true, title: true, slug: true, status: true },
    });
    if (!job) return fail("Job not found.", 404);

    const existing = await prisma.savedJob.findUnique({
      where: { candidateId_jobId: { candidateId: user.candidateProfile.id, jobId } },
    });

    if (existing) {
      await prisma.savedJob.delete({ where: { id: existing.id } });
      return ok({ saved: false, message: "Removed from saved jobs." });
    }

    const saved = await prisma.savedJob.create({
      data: { candidateId: user.candidateProfile.id, jobId },
    });

    await createNotification({
      userId: user.id,
      title: "Job Saved",
      message: `Saved "${job.title}" to your bookmarks.`,
      type: "JOB_SAVED",
      entityType: "Job",
      entityId: job.id,
      actionUrl: `/jobs/${job.slug}`,
    });

    return created({ saved: true, savedJob: saved, message: "Job saved for later." });
  } catch (err) {
    return handleApiError(err, "Failed to update saved job.");
  }
}
