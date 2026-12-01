import { prisma } from "@/lib/db.js";
import { handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";

export async function DELETE(_request, { params }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { jobId } = await params;

    await prisma.savedJob.deleteMany({
      where: { candidateId: user.candidateProfile.id, jobId },
    });

    return ok({ saved: false, message: "Job removed from saved list." });
  } catch (err) {
    return handleApiError(err, "Failed to remove saved job.");
  }
}
