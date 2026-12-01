import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { assertRecruiterJobOwnership, requireRole } from "@/lib/permissions.js";
import { jobFormSchema } from "@/lib/validations/job.js";
import { formatJobRecord, updateRecruiterJob } from "@/services/jobs/index.js";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const job = await prisma.job.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        company: true,
        skills: true,
        _count: { select: { applications: true } },
      },
    });

    if (!job) return fail("Job listing not found.", 404);
    return ok({ job: formatJobRecord(job) });
  } catch (err) {
    return handleApiError(err, "Failed to fetch job details.");
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await requireRole("RECRUITER");
    const { id } = await params;

    const existingJob = await prisma.job.findUnique({ where: { id } });
    if (!existingJob) return fail("Job listing not found.", 404);

    assertRecruiterJobOwnership(user, existingJob.recruiterId);

    if (existingJob.status === "MODERATED_CLOSED") {
      return fail(
        "This job was closed by an administrator and cannot be modified directly.",
        403
      );
    }

    const body = await request.json();
    const parsed = jobFormSchema.parse(body);
    const updated = await updateRecruiterJob({ existingJob, payload: parsed });

    return ok({ job: updated, message: "Job listing updated." });
  } catch (err) {
    return handleApiError(err, "Failed to update job listing.");
  }
}

export async function DELETE(_request, { params }) {
  try {
    const user = await requireRole("RECRUITER");
    const { id } = await params;

    const existingJob = await prisma.job.findUnique({
      where: { id },
      include: { _count: { select: { applications: true } } },
    });
    if (!existingJob) return fail("Job listing not found.", 404);

    assertRecruiterJobOwnership(user, existingJob.recruiterId);

    if (existingJob.status !== "DRAFT" && existingJob._count.applications > 0) {
      return fail(
        "Published jobs with applications cannot be deleted. Close the job listing instead.",
        400
      );
    }

    await prisma.job.delete({ where: { id } });
    return ok({ message: "Job listing deleted." });
  } catch (err) {
    return handleApiError(err, "Failed to delete job listing.");
  }
}
