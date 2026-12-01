import { prisma } from "@/lib/db.js";
import { calculateSkillMatch } from "./matcher.js";

/**
 * Evaluates and persists a deterministic ResumeJobMatch record.
 * Automatically recalculates if cached match is missing or stale
 * (i.e. job skills updated or resume re-analyzed since last calculation).
 */
export async function evaluateResumeAgainstJob({ resume, job, persist = true }) {
  const requiredSkills = (job.skills || []).filter((s) => s.isRequired).map((s) => s.name);
  const preferredSkills = (job.skills || []).filter((s) => !s.isRequired).map((s) => s.name);
  const resumeSkills = Array.isArray(resume.extractedSkills) ? resume.extractedSkills : [];

  if (persist) {
    const existing = await prisma.resumeJobMatch.findUnique({
      where: { resumeId_jobId: { resumeId: resume.id, jobId: job.id } },
    });

    const isFresh =
      existing &&
      existing.jobSkillsVersion.getTime() === job.skillsUpdatedAt.getTime() &&
      ((!existing.resumeAnalyzedAt && !resume.analyzedAt) ||
        (existing.resumeAnalyzedAt &&
          resume.analyzedAt &&
          existing.resumeAnalyzedAt.getTime() === resume.analyzedAt.getTime()));

    if (isFresh) {
      const liveExtras = calculateSkillMatch({ resumeSkills, requiredSkills, preferredSkills });
      return {
        ...liveExtras,
        calculatedAt: existing.calculatedAt,
        fromCache: true,
      };
    }
  }

  const result = calculateSkillMatch({
    resumeSkills,
    requiredSkills,
    preferredSkills,
  });

  if (persist) {
    const saved = await prisma.resumeJobMatch.upsert({
      where: { resumeId_jobId: { resumeId: resume.id, jobId: job.id } },
      update: {
        matchPercentage: result.matchPercentage ?? 0,
        matchedSkills: result.matchedSkills,
        missingSkills: result.missingSkills,
        totalRequired: result.totalRequired,
        matchedCount: result.matchedCount,
        missingCount: result.missingCount,
        jobSkillsVersion: job.skillsUpdatedAt,
        resumeAnalyzedAt: resume.analyzedAt,
        calculatedAt: new Date(),
      },
      create: {
        resumeId: resume.id,
        jobId: job.id,
        matchPercentage: result.matchPercentage ?? 0,
        matchedSkills: result.matchedSkills,
        missingSkills: result.missingSkills,
        totalRequired: result.totalRequired,
        matchedCount: result.matchedCount,
        missingCount: result.missingCount,
        jobSkillsVersion: job.skillsUpdatedAt,
        resumeAnalyzedAt: resume.analyzedAt,
      },
    });
    return { ...result, calculatedAt: saved.calculatedAt, fromCache: false };
  }

  return { ...result, calculatedAt: new Date(), fromCache: false };
}
