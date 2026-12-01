import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { formatJobRecord } from "@/services/jobs/index.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Button } from "@/components/ui/button.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { SkillBadge } from "@/components/ui/skill-badge.jsx";

export const dynamic = "force-dynamic";

export default async function RecruiterJobDetailPage({ params }) {
  const user = await getSessionUser();
  const { id } = await params;

  const jobRaw = await prisma.job.findUnique({
    where: { id },
    include: { skills: true, company: true, _count: { select: { applications: true } } },
  });

  if (!jobRaw || jobRaw.recruiterId !== user.recruiterProfile.id) notFound();
  const job = formatJobRecord(jobRaw);

  return (
    <DashboardShell
      user={user}
      title={job.title}
      subtitle={`${job.location} · ${job.applicationsCount} applicant(s)`}
      actions={
        <div className="flex gap-2">
          <Link href={`/recruiter/jobs/${job.id}/edit`}>
            <Button variant="outline" size="sm">Edit Job</Button>
          </Link>
          <Link href={`/recruiter/jobs/${job.id}/applicants`}>
            <Button size="sm">Manage Applicants</Button>
          </Link>
        </div>
      }
    >
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{job.title}</CardTitle>
          <StatusBadge status={job.status} />
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="whitespace-pre-line">{job.description}</p>
          <div>
            <p className="font-semibold mb-2">Required Skills</p>
            <div className="flex flex-wrap gap-1.5">
              {job.requiredSkills.map((s) => <SkillBadge key={s} skill={s} type="required" />)}
            </div>
          </div>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
