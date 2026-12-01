import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { adminJobModerationSchema } from "@/lib/validations/application.js";
import { createNotification } from "@/services/notifications/index.js";

export async function PATCH(request, { params }) {
  try {
    const admin = await requireRole("ADMIN");
    const { id } = await params;
    const body = await request.json();
    const parsed = adminJobModerationSchema.parse(body);

    const existing = await prisma.job.findUnique({
      where: { id },
      include: { recruiter: { select: { userId: true } } },
    });
    if (!existing) return fail("Job not found.", 404);

    const updated = await prisma.$transaction(async (tx) => {
      const job = await tx.job.update({
        where: { id },
        data: {
          status: parsed.status,
          moderationReason: parsed.moderationReason || null,
          publishedAt:
            parsed.status === "PUBLISHED" && !existing.publishedAt
              ? new Date()
              : existing.publishedAt,
        },
      });

      await tx.adminActionLog.create({
        data: {
          adminId: admin.id,
          action: `JOB_${parsed.status}`,
          targetType: "Job",
          targetId: id,
          details: {
            title: existing.title,
            previousStatus: existing.status,
            newStatus: parsed.status,
            reason: parsed.moderationReason || null,
          },
        },
      });

      if (existing.recruiter?.userId) {
        await createNotification({
          userId: existing.recruiter.userId,
          title: "Job Listing Moderated",
          message: `Administrator updated "${existing.title}" to ${parsed.status.replace(/_/g, " ")}.${parsed.moderationReason ? ` Reason: ${parsed.moderationReason}` : ""}`,
          type: "JOB_STATUS",
          entityType: "Job",
          entityId: id,
          actionUrl: `/recruiter/jobs/${id}`,
          tx,
        });
      }

      return job;
    });

    return ok({ job: updated, message: "Job status updated." });
  } catch (err) {
    return handleApiError(err, "Failed to moderate job.");
  }
}

export async function DELETE(_request, { params }) {
  try {
    const admin = await requireRole("ADMIN");
    const { id } = await params;

    const existing = await prisma.job.findUnique({
      where: { id },
      select: { id: true, title: true, recruiter: { select: { userId: true } } },
    });
    if (!existing) return fail("Job not found.", 404);

    await prisma.$transaction(async (tx) => {
      await tx.job.delete({ where: { id } });
      await tx.adminActionLog.create({
        data: {
          adminId: admin.id,
          action: "JOB_DELETED",
          targetType: "Job",
          targetId: id,
          details: { title: existing.title },
        },
      });
    });

    return ok({ message: "Job listing removed permanently." });
  } catch (err) {
    return handleApiError(err, "Failed to delete job listing.");
  }
}
