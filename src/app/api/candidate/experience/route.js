import { prisma } from "@/lib/db.js";
import { created, handleApiError } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { experienceSchema } from "@/lib/validations/candidate.js";
import { syncCandidateProfileCompletion } from "@/services/candidates/profile-completion.js";

export async function POST(request) {
  try {
    const user = await requireRole("CANDIDATE");
    const body = await request.json();
    const parsed = experienceSchema.parse(body);

    const entry = await prisma.$transaction(async (tx) => {
      const item = await tx.candidateExperience.create({
        data: {
          candidateId: user.candidateProfile.id,
          company: parsed.company,
          role: parsed.role,
          employmentType: parsed.employmentType ?? null,
          startDate: parsed.startDate,
          endDate: parsed.isCurrent ? null : parsed.endDate || null,
          isCurrent: parsed.isCurrent,
          description: parsed.description || null,
        },
      });
      await syncCandidateProfileCompletion(user.candidateProfile.id, tx);
      return item;
    });

    return created({ experience: entry });
  } catch (err) {
    return handleApiError(err, "Failed to add experience entry.");
  }
}
