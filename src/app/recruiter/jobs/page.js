import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { formatJobRecord } from "@/services/jobs/index.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { RecruiterJobsClient } from "@/components/recruiter/recruiter-jobs-client.jsx";

export const dynamic = "force-dynamic";

export default async function RecruiterJobsPage() {
  const user = await getSessionUser();
  const jobs = await prisma.job.findMany({
    where: { recruiterId: user.recruiterProfile.id },
    orderBy: { updatedAt: "desc" },
    include: {
      company: true,
      skills: true,
      _count: { select: { applications: true } },
    },
  });

  return (
    <DashboardShell
      user={user}
      title="Manage Job Listings"
      subtitle="Create drafts, publish openings, close roles, and review applicants."
    >
      <RecruiterJobsClient initialJobs={jobs.map(formatJobRecord)} />
    </DashboardShell>
  );
}
