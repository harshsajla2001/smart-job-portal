import Link from "next/link";
import {
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileEdit,
  PlusCircle,
  Trophy,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { StatCard } from "@/components/ui/stat-card.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Button } from "@/components/ui/button.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { formatDate } from "@/lib/utils.js";

export const dynamic = "force-dynamic";

export default async function RecruiterDashboardPage() {
  const user = await getSessionUser();
  const recruiterId = user.recruiterProfile.id;

  const [
    publishedJobsCount,
    draftJobsCount,
    closedJobsCount,
    totalApplications,
    underReviewCount,
    shortlistedCount,
    interviewCount,
    selectedCount,
    recentApplications,
    jobsPerformance,
  ] = await Promise.all([
    prisma.job.count({ where: { recruiterId, status: "PUBLISHED" } }),
    prisma.job.count({ where: { recruiterId, status: "DRAFT" } }),
    prisma.job.count({ where: { recruiterId, status: { in: ["CLOSED", "MODERATED_CLOSED"] } } }),
    prisma.application.count({ where: { job: { recruiterId } } }),
    prisma.application.count({ where: { job: { recruiterId }, status: "UNDER_REVIEW" } }),
    prisma.application.count({ where: { job: { recruiterId }, status: "SHORTLISTED" } }),
    prisma.application.count({ where: { job: { recruiterId }, status: "INTERVIEW" } }),
    prisma.application.count({ where: { job: { recruiterId }, status: "SELECTED" } }),
    prisma.application.findMany({
      where: { job: { recruiterId } },
      orderBy: { appliedAt: "desc" },
      take: 6,
      include: {
        job: { select: { title: true } },
        candidate: { include: { user: { select: { name: true, email: true } } } },
      },
    }),
    prisma.job.findMany({
      where: { recruiterId },
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: {
        _count: { select: { applications: true } },
      },
    }),
  ]);

  return (
    <DashboardShell
      user={user}
      title="Recruiter Dashboard"
      subtitle={`Managing talent pipeline for ${user.recruiterProfile.company?.name || "your company"}`}
      actions={
        <Link href="/recruiter/jobs/new">
          <Button size="sm">
            <PlusCircle className="h-4 w-4" /> Post New Job
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Active Jobs" value={publishedJobsCount} icon={Briefcase} accent="success" />
          <StatCard title="Draft Jobs" value={draftJobsCount} icon={FileEdit} />
          <StatCard title="Closed Jobs" value={closedJobsCount} icon={Clock} accent="warning" />
          <StatCard title="Total Applicants" value={totalApplications} icon={Users} accent="primary" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Under Review" value={underReviewCount} icon={ClipboardList} accent="warning" />
          <StatCard title="Shortlisted" value={shortlistedCount} icon={CheckCircle2} accent="primary" />
          <StatCard title="Interviews" value={interviewCount} icon={CalendarCheck} accent="primary" />
          <StatCard title="Selected" value={selectedCount} icon={Trophy} accent="success" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Applicants */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Applications Received</CardTitle>
            </CardHeader>
            <CardContent>
              {recentApplications.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No applications received yet. Publish a job to attract candidates.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {recentApplications.map((app) => (
                    <Link
                      key={app.id}
                      href={`/recruiter/applications/${app.id}`}
                      className="flex items-center justify-between py-3 px-2 -mx-2 rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{app.candidate.user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {app.job.title} · {formatDate(app.appliedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {app.matchScore !== null && (
                          <Badge variant="outline">{app.matchScore}% match</Badge>
                        )}
                        <StatusBadge status={app.status} />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Job Performance */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Job Listings Summary</CardTitle>
              <Link href="/recruiter/jobs" className="text-xs font-medium text-primary hover:underline">
                Manage All →
              </Link>
            </CardHeader>
            <CardContent>
              {jobsPerformance.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  You haven&apos;t created any job listings yet.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {jobsPerformance.map((j) => (
                    <div key={j.id} className="flex items-center justify-between py-3 gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/recruiter/jobs/${j.id}/applicants`}
                          className="truncate block text-sm font-semibold hover:text-primary"
                        >
                          {j.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {j._count.applications} applicant(s) · {j.viewsCount} views
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={j.status} />
                        <Link href={`/recruiter/jobs/${j.id}/applicants`}>
                          <Button variant="outline" size="sm">Applicants</Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
