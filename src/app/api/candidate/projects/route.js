import { prisma } from "@/lib/db.js";
import { created, handleApiError } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { projectSchema } from "@/lib/validations/candidate.js";
import { syncCandidateProfileCompletion } from "@/services/candidates/profile-completion.js";

export async function POST(request) {
  try {
    const user = await requireRole("CANDIDATE");
    const body = await request.json();
    const parsed = projectSchema.parse(body);

    const project = await prisma.$transaction(async (tx) => {
      const item = await tx.candidateProject.create({
        data: {
          candidateId: user.candidateProfile.id,
          name: parsed.name,
          description: parsed.description || null,
          technologies: parsed.technologies || [],
          projectUrl: parsed.projectUrl || null,
          githubUrl: parsed.githubUrl || null,
        },
      });
      await syncCandidateProfileCompletion(user.candidateProfile.id, tx);
      return item;
    });

    return created({ project });
  } catch (err) {
    return handleApiError(err, "Failed to add project.");
  }
}
