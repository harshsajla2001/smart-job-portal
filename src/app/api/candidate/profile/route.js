import { prisma } from "@/lib/db.js";
import { handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { candidateProfileUpdateSchema } from "@/lib/validations/candidate.js";
import { normalizeSkillList } from "@/services/matching/skill-dictionary.js";
import { syncCandidateProfileCompletion } from "@/services/candidates/profile-completion.js";

export async function GET() {
  try {
    const user = await requireRole("CANDIDATE");

    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: user.id },
      include: {
        user: { select: { id: true, name: true, email: true, emailVerified: true, createdAt: true } },
        skills: { orderBy: { name: "asc" } },
        educations: { orderBy: { startDate: "desc" } },
        experiences: { orderBy: { startDate: "desc" } },
        projects: { orderBy: { createdAt: "desc" } },
        resumes: { orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }] },
      },
    });

    return ok({ profile });
  } catch (err) {
    return handleApiError(err, "Failed to load candidate profile.");
  }
}

export async function PUT(request) {
  try {
    const user = await requireRole("CANDIDATE");
    const body = await request.json();
    const parsed = candidateProfileUpdateSchema.parse(body);

    const candidateId = user.candidateProfile?.id;
    const normalizedSkills = parsed.skills ? normalizeSkillList(parsed.skills) : null;

    const updatedProfile = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { name: parsed.name },
      });

      await tx.candidateProfile.update({
        where: { id: candidateId },
        data: {
          headline: parsed.headline || null,
          phone: parsed.phone || null,
          location: parsed.location || null,
          summary: parsed.summary || null,
          linkedinUrl: parsed.linkedinUrl || null,
          githubUrl: parsed.githubUrl || null,
          portfolioUrl: parsed.portfolioUrl || null,
          preferredEmploymentType: parsed.preferredEmploymentType ?? null,
          preferredWorkMode: parsed.preferredWorkMode ?? null,
          preferredLocations: parsed.preferredLocations ?? undefined,
          desiredRole: parsed.desiredRole || null,
          expectedSalary: parsed.expectedSalary || null,
          availability: parsed.availability || null,
        },
      });

      if (normalizedSkills) {
        await tx.candidateSkill.deleteMany({ where: { candidateId } });
        if (normalizedSkills.length > 0) {
          await tx.candidateSkill.createMany({
            data: normalizedSkills.map((skill) => ({
              candidateId,
              name: skill,
              normalizedName: skill,
            })),
          });
        }
      }

      await syncCandidateProfileCompletion(candidateId, tx);

      return tx.candidateProfile.findUnique({
        where: { id: candidateId },
        include: {
          user: { select: { id: true, name: true, email: true, emailVerified: true } },
          skills: { orderBy: { name: "asc" } },
          educations: { orderBy: { startDate: "desc" } },
          experiences: { orderBy: { startDate: "desc" } },
          projects: { orderBy: { createdAt: "desc" } },
          resumes: { orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }] },
        },
      });
    });

    return ok({ profile: updatedProfile, message: "Profile updated successfully." });
  } catch (err) {
    return handleApiError(err, "Failed to update candidate profile.");
  }
}
