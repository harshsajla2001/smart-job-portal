import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { AdminJobsClient } from "@/components/admin/admin-jobs-client.jsx";

export const dynamic = "force-dynamic";

export default async function AdminJobsPage() {
  const user = await getSessionUser();
  const jobs = await prisma.job.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      company: { select: { id: true, name: true, slug: true } },
      recruiter: { include: { user: { select: { name: true, email: true } } } },
      _count: { select: { applications: true } },
    },
  });

  return (
    <DashboardShell
      user={user}
      title="Job Moderation"
      subtitle="Review platform job listings, close policy-violating posts, or reopen listings."
    >
      <AdminJobsClient initialJobs={jobs} />
    </DashboardShell>
  );
}
