import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { formatJobRecord } from "@/services/jobs/index.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { SkillBadge } from "@/components/ui/skill-badge.jsx";

export const dynamic = "force-dynamic";

export default async function AdminJobDetailPage({ params }) {
  const admin = await getSessionUser();
  const { id } = await params;

  const jobRaw = await prisma.job.findUnique({
    where: { id },
    include: {
      company: true,
      recruiter: { include: { user: { select: { name: true, email: true } } } },
      skills: true,
      _count: { select: { applications: true } },
    },
  });
  if (!jobRaw) notFound();
  const job = formatJobRecord(jobRaw);

  return (
    <DashboardShell user={admin} title={job.title} subtitle={`Company: ${job.company.name}`}>
      <div className="space-y-6 max-w-3xl">
        <Link href="/admin/jobs" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Job Moderation
        </Link>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{job.title}</CardTitle>
            <StatusBadge status={job.status} />
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p><strong>Company:</strong> {job.company.name}</p>
            <p><strong>Recruiter Owner:</strong> {jobRaw.recruiter.user.name} ({jobRaw.recruiter.user.email})</p>
            <p><strong>Location:</strong> {job.location}</p>
            <p><strong>Applications:</strong> {job.applicationsCount}</p>
            <div className="border-t border-border pt-3 whitespace-pre-line">{job.description}</div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {job.requiredSkills.map((s) => <SkillBadge key={s} skill={s} type="required" />)}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
