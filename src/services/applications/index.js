import { prisma } from "@/lib/db.js";
import { AuthError } from "@/lib/permissions.js";
import { calculateSkillMatch } from "@/services/matching/matcher.js";
import { createNotification } from "@/services/notifications/index.js";
import { canCandidateWithdraw, canRecruiterTransitionStatus } from "./status-transitions.js";

export async function submitJobApplication({ user, jobId, resumeId, coverLetter }) {
  const candidateProfileId = user.candidateProfile?.id;
  if (!candidateProfileId) {
    throw new AuthError("Candidate profile not found.", 404);
  }

  const [job, resume, existing] = await Promise.all([
    prisma.job.findUnique({
      where: { id: jobId },
      include: {
        company: { select: { name: true } },
        recruiter: { select: { userId: true } },
        skills: true,
      },
    }),
    prisma.resume.findUnique({ where: { id: resumeId } }),
    prisma.application.findUnique({
      where: { candidateId_jobId: { candidateId: candidateProfileId, jobId } },
    }),
  ]);

  if (!job) {
    throw new AuthError("Job listing not found.", 404);
  }
  if (job.status !== "PUBLISHED") {
    throw new AuthError("This job listing is not currently accepting applications.", 400);
  }
  if (job.expiresAt && job.expiresAt < new Date()) {
    throw new AuthError("This job listing has expired.", 400);
  }
  if (!resume || resume.candidateId !== candidateProfileId) {
    throw new AuthError("Selected resume is invalid or does not belong to you.", 403);
  }
  if (existing) {
    throw new AuthError("You have already applied to this job.", 409);
  }

  const requiredSkills = job.skills.filter((s) => s.isRequired).map((s) => s.name);
  const preferredSkills = job.skills.filter((s) => !s.isRequired).map((s) => s.name);
  const resumeSkills = Array.isArray(resume.extractedSkills) ? resume.extractedSkills : [];

  const match = calculateSkillMatch({
    resumeSkills,
    requiredSkills,
    preferredSkills,
  });

  const application = await prisma.$transaction(async (tx) => {
    const created = await tx.application.create({
      data: {
        candidateId: candidateProfileId,
        jobId: job.id,
        resumeId: resume.id,
        coverLetter: coverLetter || null,
        status: "APPLIED",
        matchScore: match.matchPercentage,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        matchCalculatedAt: new Date(),
        statusHistory: {
          create: {
            previousStatus: null,
            newStatus: "APPLIED",
            changedById: user.id,
            note: "Application submitted by candidate.",
          },
        },
      },
      include: {
        job: { select: { id: true, title: true, slug: true, company: { select: { name: true } } } },
        resume: { select: { id: true, title: true, originalFilename: true } },
      },
    });

    await tx.resumeJobMatch.upsert({
      where: { resumeId_jobId: { resumeId: resume.id, jobId: job.id } },
      update: {
        matchPercentage: match.matchPercentage ?? 0,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        totalRequired: match.totalRequired,
        matchedCount: match.matchedCount,
        missingCount: match.missingCount,
        jobSkillsVersion: job.skillsUpdatedAt,
        resumeAnalyzedAt: resume.analyzedAt,
        calculatedAt: new Date(),
      },
      create: {
        resumeId: resume.id,
        jobId: job.id,
        matchPercentage: match.matchPercentage ?? 0,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        totalRequired: match.totalRequired,
        matchedCount: match.matchedCount,
        missingCount: match.missingCount,
        jobSkillsVersion: job.skillsUpdatedAt,
        resumeAnalyzedAt: resume.analyzedAt,
      },
    });

    await createNotification({
      userId: user.id,
      title: "Application Submitted",
      message: `Your application for "${job.title}" at ${job.company.name} was submitted successfully.`,
      type: "APPLICATION_SUBMITTED",
      entityType: "Application",
      entityId: created.id,
      actionUrl: `/candidate/applications/${created.id}`,
      tx,
    });

    if (job.recruiter?.userId) {
      await createNotification({
        userId: job.recruiter.userId,
        title: "New Applicant Received",
        message: `${user.name} applied for "${job.title}".`,
        type: "NEW_APPLICANT",
        entityType: "Application",
        entityId: created.id,
        actionUrl: `/recruiter/applications/${created.id}`,
        tx,
      });
    }

    return created;
  });

  return application;
}

export async function recruiterUpdateApplication({ user, applicationId, status, note, recruiterNotes }) {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      job: {
        select: { id: true, title: true, recruiterId: true, company: { select: { name: true } } },
      },
      candidate: { select: { userId: true } },
    },
  });

  if (!application) {
    throw new AuthError("Application not found.", 404);
  }
  if (!user.recruiterProfile?.id || application.job.recruiterId !== user.recruiterProfile.id) {
    throw new AuthError("Forbidden: you do not own this job listing.", 403);
  }

  if (!canRecruiterTransitionStatus(application.status, status)) {
    throw new AuthError(
      `Cannot transition application from ${application.status} to ${status}.`,
      400
    );
  }

  const statusChanged = application.status !== status;

  const updated = await prisma.$transaction(async (tx) => {
    const app = await tx.application.update({
      where: { id: applicationId },
      data: {
        status,
        recruiterNotes:
          recruiterNotes !== undefined ? recruiterNotes : application.recruiterNotes,
      },
      include: {
        statusHistory: {
          orderBy: { createdAt: "desc" },
          include: { changedBy: { select: { id: true, name: true, role: true } } },
        },
      },
    });

    if (statusChanged || (note && note.trim())) {
      await tx.applicationStatusHistory.create({
        data: {
          applicationId,
          previousStatus: application.status,
          newStatus: status,
          changedById: user.id,
          note: note?.trim() || (statusChanged ? `Status updated to ${status.replace(/_/g, " ")}.` : "Review note added."),
        },
      });
    }

    if (statusChanged && application.candidate?.userId) {
      await createNotification({
        userId: application.candidate.userId,
        title: "Application Status Updated",
        message: `Your application for "${application.job.title}" at ${application.job.company.name} is now ${status.replace(/_/g, " ")}.`,
        type: "APPLICATION_STATUS",
        entityType: "Application",
        entityId: applicationId,
        actionUrl: `/candidate/applications/${applicationId}`,
        tx,
      });
    }

    return app;
  });

  return updated;
}

export async function candidateWithdrawApplication({ user, applicationId }) {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      job: { select: { title: true, recruiter: { select: { userId: true } } } },
    },
  });

  if (!application) {
    throw new AuthError("Application not found.", 404);
  }
  if (!user.candidateProfile?.id || application.candidateId !== user.candidateProfile.id) {
    throw new AuthError("Forbidden: you do not own this application.", 403);
  }
  if (!canCandidateWithdraw(application.status)) {
    throw new AuthError(`Applications with status ${application.status} cannot be withdrawn.`, 400);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.application.update({
      where: { id: applicationId },
      data: { status: "WITHDRAWN" },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId,
        previousStatus: application.status,
        newStatus: "WITHDRAWN",
        changedById: user.id,
        note: "Application withdrawn by candidate.",
      },
    });

    if (application.job?.recruiter?.userId) {
      await createNotification({
        userId: application.job.recruiter.userId,
        title: "Application Withdrawn",
        message: `${user.name} withdrew their application for "${application.job.title}".`,
        type: "APPLICATION_STATUS",
        entityType: "Application",
        entityId: applicationId,
        actionUrl: `/recruiter/applications/${applicationId}`,
        tx,
      });
    }

    return updated;
  });
}
