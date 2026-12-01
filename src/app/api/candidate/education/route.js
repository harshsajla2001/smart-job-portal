import { prisma } from "@/lib/db.js";
import { created, handleApiError } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { educationSchema } from "@/lib/validations/candidate.js";
import { syncCandidateProfileCompletion } from "@/services/candidates/profile-completion.js";

export async function POST(request) {
  try {
    const user = await requireRole("CANDIDATE");
    const body = await request.json();
    const parsed = educationSchema.parse(body);

    const entry = await prisma.$transaction(async (tx) => {
      const item = await tx.candidateEducation.create({
        data: {
          candidateId: user.candidateProfile.id,
          institution: parsed.institution,
          degree: parsed.degree,
          fieldOfStudy: parsed.fieldOfStudy || null,
          startDate: parsed.startDate,
          endDate: parsed.isCurrent ? null : parsed.endDate || null,
          isCurrent: parsed.isCurrent,
          description: parsed.description || null,
        },
      });
      await syncCandidateProfileCompletion(user.candidateProfile.id, tx);
      return item;
    });

    return created({ education: entry });
  } catch (err) {
    return handleApiError(err, "Failed to add education entry.");
  }
}
