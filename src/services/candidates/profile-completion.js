import { prisma } from "@/lib/db.js";

/**
 * Calculates deterministic candidate profile completion percentage (0–100).
 */
export function calculateProfileCompletion({
  user,
  profile,
  skillsCount = 0,
  educationsCount = 0,
  experiencesCount = 0,
  projectsCount = 0,
  resumesCount = 0,
}) {
  let score = 0;

  if (user?.name) score += 10;
  if (profile?.headline) score += 10;
  if (profile?.location) score += 10;
  if (profile?.summary && profile.summary.trim().length >= 20) score += 15;
  if (skillsCount > 0) score += 15;
  if (educationsCount > 0) score += 10;
  if (experiencesCount > 0 || projectsCount > 0) score += 10;
  if (resumesCount > 0) score += 15;
  if (profile?.linkedinUrl || profile?.githubUrl || profile?.portfolioUrl) score += 5;

  return Math.min(100, score);
}

export async function syncCandidateProfileCompletion(candidateProfileId, tx = null) {
  const db = tx || prisma;
  const profile = await db.candidateProfile.findUnique({
    where: { id: candidateProfileId },
    include: {
      user: { select: { name: true } },
      _count: {
        select: {
          skills: true,
          educations: true,
          experiences: true,
          projects: true,
          resumes: true,
        },
      },
    },
  });

  if (!profile) return 0;

  const completion = calculateProfileCompletion({
    user: profile.user,
    profile,
    skillsCount: profile._count.skills,
    educationsCount: profile._count.educations,
    experiencesCount: profile._count.experiences,
    projectsCount: profile._count.projects,
    resumesCount: profile._count.resumes,
  });

  await db.candidateProfile.update({
    where: { id: candidateProfileId },
    data: { profileCompletion: completion },
  });

  return completion;
}
