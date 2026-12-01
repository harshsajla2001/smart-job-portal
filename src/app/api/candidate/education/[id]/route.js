import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { educationSchema } from "@/lib/validations/candidate.js";
import { syncCandidateProfileCompletion } from "@/services/candidates/profile-completion.js";

export async function PUT(request, { params }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id } = await params;
    const body = await request.json();
    const parsed = educationSchema.parse(body);

    const existing = await prisma.candidateEducation.findUnique({ where: { id } });
    if (!existing || existing.candidateId !== user.candidateProfile.id) {
      return fail("Education entry not found.", 404);
    }

    const updated = await prisma.candidateEducation.update({
      where: { id },
      data: {
        institution: parsed.institution,
        degree: parsed.degree,
        fieldOfStudy: parsed.fieldOfStudy || null,
        startDate: parsed.startDate,
        endDate: parsed.isCurrent ? null : parsed.endDate || null,
        isCurrent: parsed.isCurrent,
        description: parsed.description || null,
      },
    });

    return ok({ education: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update education entry.");
  }
}

export async function DELETE(_request, { params }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id } = await params;

    const existing = await prisma.candidateEducation.findUnique({ where: { id } });
    if (!existing || existing.candidateId !== user.candidateProfile.id) {
      return fail("Education entry not found.", 404);
    }

    await prisma.$transaction(async (tx) => {
      await tx.candidateEducation.delete({ where: { id } });
      await syncCandidateProfileCompletion(user.candidateProfile.id, tx);
    });

    return ok({ message: "Education entry deleted." });
  } catch (err) {
    return handleApiError(err, "Failed to delete education entry.");
  }
}
