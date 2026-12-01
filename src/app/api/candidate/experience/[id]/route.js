import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { experienceSchema } from "@/lib/validations/candidate.js";
import { syncCandidateProfileCompletion } from "@/services/candidates/profile-completion.js";

export async function PUT(request, { params }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id } = await params;
    const body = await request.json();
    const parsed = experienceSchema.parse(body);

    const existing = await prisma.candidateExperience.findUnique({ where: { id } });
    if (!existing || existing.candidateId !== user.candidateProfile.id) {
      return fail("Experience entry not found.", 404);
    }

    const updated = await prisma.candidateExperience.update({
      where: { id },
      data: {
        company: parsed.company,
        role: parsed.role,
        employmentType: parsed.employmentType ?? null,
        startDate: parsed.startDate,
        endDate: parsed.isCurrent ? null : parsed.endDate || null,
        isCurrent: parsed.isCurrent,
        description: parsed.description || null,
      },
    });

    return ok({ experience: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update experience entry.");
  }
}

export async function DELETE(_request, { params }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id } = await params;

    const existing = await prisma.candidateExperience.findUnique({ where: { id } });
    if (!existing || existing.candidateId !== user.candidateProfile.id) {
      return fail("Experience entry not found.", 404);
    }

    await prisma.$transaction(async (tx) => {
      await tx.candidateExperience.delete({ where: { id } });
      await syncCandidateProfileCompletion(user.candidateProfile.id, tx);
    });

    return ok({ message: "Experience entry deleted." });
  } catch (err) {
    return handleApiError(err, "Failed to delete experience entry.");
  }
}
