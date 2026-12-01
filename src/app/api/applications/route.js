import { prisma } from "@/lib/db.js";
import { created, fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import {
  createApplicationSchema,
} from "@/lib/validations/application.js";
import { submitJobApplication } from "@/services/applications/index.js";

export async function GET(request) {
  try {
    const user = await requireRole(["CANDIDATE", "RECRUITER"]);
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "ALL";
    const jobId = searchParams.get("jobId") || "";

    if (user.role === "CANDIDATE") {
      const where = { candidateId: user.candidateProfile.id };
      if (status !== "ALL") where.status = status;

      const applications = await prisma.application.findMany({
        where,
        orderBy: { appliedAt: "desc" },
        select: {
          id: true,
          status: true,
          coverLetter: true,
          matchScore: true,
          matchedSkills: true,
          missingSkills: true,
          appliedAt: true,
          updatedAt: true,
          // NOTE: recruiterNotes intentionally omitted for candidate privacy
          job: {
            select: {
              id: true,
              title: true,
              slug: true,
              location: true,
              workMode: true,
              employmentType: true,
              status: true,
              company: { select: { id: true, name: true, slug: true, logoUrl: true } },
            },
          },
          resume: {
            select: { id: true, title: true, originalFilename: true, fileType: true },
          },
          statusHistory: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      });

      return ok({ applications });
    }

    // RECRUITER view: applications for recruiter's own jobs
    const where = {
      job: { recruiterId: user.recruiterProfile.id },
    };
    if (jobId) where.jobId = jobId;
    if (status !== "ALL") where.status = status;

    const applications = await prisma.application.findMany({
      where,
      orderBy: { appliedAt: "desc" },
      include: {
        job: { select: { id: true, title: true, slug: true, status: true } },
        resume: {
          select: {
            id: true,
            title: true,
            originalFilename: true,
            fileType: true,
            extractedSkills: true,
            processingStatus: true,
          },
        },
        candidate: {
          select: {
            id: true,
            headline: true,
            location: true,
            user: { select: { id: true, name: true, email: true } },
            skills: { select: { name: true } },
          },
        },
      },
    });

    return ok({ applications });
  } catch (err) {
    return handleApiError(err, "Failed to load applications.");
  }
}

export async function POST(request) {
  try {
    const user = await requireRole("CANDIDATE");
    const body = await request.json();
    const parsed = createApplicationSchema.parse(body);

    const application = await submitJobApplication({
      user,
      jobId: parsed.jobId,
      resumeId: parsed.resumeId,
      coverLetter: parsed.coverLetter,
    });

    return created({
      application,
      message: "Application submitted successfully.",
    });
  } catch (err) {
    if (err?.code === "P2002") {
      return fail("You have already applied to this job.", 409);
    }
    return handleApiError(err, "Failed to submit application.");
  }
}
