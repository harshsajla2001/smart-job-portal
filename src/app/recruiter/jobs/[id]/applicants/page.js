import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { ApplicantsPipelineClient } from "@/components/recruiter/applicants-pipeline-client.jsx";

export const dynamic = "force-dynamic";

export default async function RecruiterJobApplicantsPage({ params }) {
  const user = await getSessionUser();
  const { id } = await params;

  const job = await prisma.job.findUnique({
    where: { id },
    select: { id: true, title: true, recruiterId: true, location: true },
  });

  if (!job || job.recruiterId !== user.recruiterProfile.id) {
    notFound();
  }

  const applications = await prisma.application.findMany({
    where: { jobId: job.id },
    orderBy: { appliedAt: "desc" },
    include: {
      resume: { select: { id: true, originalFilename: true, title: true } },
      candidate: {
        select: {
          id: true,
          headline: true,
          location: true,
          user: { select: { name: true, email: true } },
        },
      },
    },
  });

  return (
    <DashboardShell
      user={user}
      title={`Applicants: ${job.title}`}
      subtitle={`${applications.length} total applicant(s) · Match scores are informational only.`}
    >
      <div className="space-y-4">
        <Link
          href="/recruiter/jobs"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Manage Jobs
        </Link>
        <ApplicantsPipelineClient applications={applications} />
      </div>
    </DashboardShell>
  );
}
