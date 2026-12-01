import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { formatJobRecord } from "@/services/jobs/index.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { SavedJobsClient } from "@/components/candidates/saved-jobs-client.jsx";

export const dynamic = "force-dynamic";

export default async function CandidateSavedJobsPage() {
  const user = await getSessionUser();
  const rows = await prisma.savedJob.findMany({
    where: { candidateId: user.candidateProfile.id },
    orderBy: { createdAt: "desc" },
    include: {
      job: {
        include: {
          company: { select: { id: true, name: true, slug: true } },
          skills: true,
        },
      },
    },
  });

  const savedJobs = rows.map((r) => ({
    id: r.id,
    savedAt: r.createdAt,
    job: formatJobRecord(r.job),
  }));

  return (
    <DashboardShell
      user={user}
      title="Saved Jobs"
      subtitle="Bookmarked opportunities ready for quick comparison and application."
    >
      <SavedJobsClient initialSaved={savedJobs} />
    </DashboardShell>
  );
}
