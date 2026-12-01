import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { updateApplicationStatusSchema } from "@/lib/validations/application.js";
import {
  candidateWithdrawApplication,
  recruiterUpdateApplication,
} from "@/services/applications/index.js";
import { evaluateResumeAgainstJob } from "@/services/matching/match-service.js";

export async function GET(_request, { params }) {
  try {
    const user = await requireRole(["CANDIDATE", "RECRUITER", "ADMIN"]);
    const { id } = await params;

    const application = await prisma.application.findUnique({
      where: { id },
      include: {
        job: {
          include: {
            company: true,
            skills: true,
          },
        },
        resume: true,
        candidate: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            skills: true,
            educations: { orderBy: { startDate: "desc" } },
            experiences: { orderBy: { startDate: "desc" } },
            projects: { orderBy: { createdAt: "desc" } },
          },
        },
        statusHistory: {
          orderBy: { createdAt: "desc" },
          include: { changedBy: { select: { id: true, name: true, role: true } } },
        },
      },
    });

    if (!application) return fail("Application not found.", 404);

    if (user.role === "CANDIDATE") {
      if (application.candidateId !== user.candidateProfile?.id) {
        return fail("Forbidden: you do not own this application.", 403);
      }
      // Strip private recruiterNotes before returning to candidate
      const { recruiterNotes: _omitted, ...safeApplication } = application;
      return ok({ application: safeApplication });
    }

    if (user.role === "RECRUITER") {
      if (application.job.recruiterId !== user.recruiterProfile?.id) {
        return fail("Forbidden: this application does not belong to your job listing.", 403);
      }
    }

    // Recruiter / Admin gets live deterministic match evaluation too
    const liveMatch = await evaluateResumeAgainstJob({
      resume: application.resume,
      job: application.job,
      persist: true,
    });

    return ok({ application, liveMatch });
  } catch (err) {
    return handleApiError(err, "Failed to load application details.");
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await requireRole(["CANDIDATE", "RECRUITER"]);
    const { id } = await params;
    const body = await request.json();

    if (user.role === "CANDIDATE") {
      if (body.action !== "WITHDRAW") {
        return fail("Candidates may only withdraw their own applications.", 403);
      }
      const updated = await candidateWithdrawApplication({ user, applicationId: id });
      return ok({ application: updated, message: "Application withdrawn." });
    }

    const parsed = updateApplicationStatusSchema.parse(body);
    const updated = await recruiterUpdateApplication({
      user,
      applicationId: id,
      status: parsed.status,
      note: parsed.note,
      recruiterNotes: parsed.recruiterNotes,
    });

    return ok({ application: updated, message: "Application updated successfully." });
  } catch (err) {
    return handleApiError(err, "Failed to update application.");
  }
}
