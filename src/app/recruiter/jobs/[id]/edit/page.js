import { notFound } from "next/navigation";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { formatJobRecord } from "@/services/jobs/index.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { JobForm } from "@/components/recruiter/job-form.jsx";

export const dynamic = "force-dynamic";

export default async function RecruiterEditJobPage({ params }) {
  const user = await getSessionUser();
  const { id } = await params;

  const job = await prisma.job.findUnique({
    where: { id },
    include: { skills: true, company: true },
  });

  if (!job || job.recruiterId !== user.recruiterProfile.id) {
    notFound();
  }

  return (
    <DashboardShell user={user} title={`Edit: ${job.title}`} subtitle="Update job requirements or status.">
      <JobForm initialJob={formatJobRecord(job)} />
    </DashboardShell>
  );
}
