import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { projectSchema } from "@/lib/validations/candidate.js";
import { syncCandidateProfileCompletion } from "@/services/candidates/profile-completion.js";

export async function PUT(request, { params }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id } = await params;
    const body = await request.json();
    const parsed = projectSchema.parse(body);

    const existing = await prisma.candidateProject.findUnique({ where: { id } });
    if (!existing || existing.candidateId !== user.candidateProfile.id) {
      return fail("Project not found.", 404);
    }

    const updated = await prisma.candidateProject.update({
      where: { id },
      data: {
        name: parsed.name,
        description: parsed.description || null,
        technologies: parsed.technologies || [],
        projectUrl: parsed.projectUrl || null,
        githubUrl: parsed.githubUrl || null,
      },
    });

    return ok({ project: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update project.");
  }
}

export async function DELETE(_request, { params }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id } = await params;

    const existing = await prisma.candidateProject.findUnique({ where: { id } });
    if (!existing || existing.candidateId !== user.candidateProfile.id) {
      return fail("Project not found.", 404);
    }

    await prisma.$transaction(async (tx) => {
      await tx.candidateProject.delete({ where: { id } });
      await syncCandidateProfileCompletion(user.candidateProfile.id, tx);
    });

    return ok({ message: "Project deleted." });
  } catch (err) {
    return handleApiError(err, "Failed to delete project.");
  }
}
