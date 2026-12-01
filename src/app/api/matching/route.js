import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { evaluateResumeAgainstJob } from "@/services/matching/match-service.js";

export async function POST(request) {
  try {
    const user = await requireRole(["CANDIDATE", "RECRUITER", "ADMIN"]);
    const { resumeId, jobId } = await request.json();

    if (!resumeId || !jobId) {
      return fail("Both resumeId and jobId are required.", 400);
    }

    const [resume, job] = await Promise.all([
      prisma.resume.findUnique({ where: { id: resumeId } }),
      prisma.job.findUnique({ where: { id: jobId }, include: { skills: true } }),
    ]);

    if (!resume || !job) {
      return fail("Resume or job not found.", 404);
    }

    if (user.role === "CANDIDATE" && resume.candidateId !== user.candidateProfile?.id) {
      return fail("Forbidden: you can only match your own resumes.", 403);
    }
    if (user.role === "RECRUITER" && job.recruiterId !== user.recruiterProfile?.id) {
      return fail("Forbidden: you can only inspect matches for your own jobs.", 403);
    }

    const match = await evaluateResumeAgainstJob({ resume, job, persist: true });
    return ok({ match });
  } catch (err) {
    return handleApiError(err, "Failed to evaluate resume match.");
  }
}
