import Link from "next/link";
import {
  Bookmark,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Sparkles,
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
import { calculateSkillMatch } from "@/services/matching/matcher.js";

export const dynamic = "force-dynamic";

export default async function CandidateDashboardPage() {
  const user = await getSessionUser();
  const candidateId = user.candidateProfile.id;

  const [
    profile,
    totalApplications,
    underReviewCount,
    shortlistedCount,
    interviewCount,
    savedJobsCount,
    recentApplications,
    publishedJobs,
  ] = await Promise.all([
    prisma.candidateProfile.findUnique({
      where: { id: candidateId },
      include: {
        skills: true,
        resumes: { where: { isPrimary: true }, take: 1 },
      },
    }),
    prisma.application.count({ where: { candidateId } }),
    prisma.application.count({ where: { candidateId, status: "UNDER_REVIEW" } }),
    prisma.application.count({ where: { candidateId, status: "SHORTLISTED" } }),
    prisma.application.count({ where: { candidateId, status: "INTERVIEW" } }),
    prisma.savedJob.count({ where: { candidateId } }),
    prisma.application.findMany({
      where: { candidateId },
      orderBy: { appliedAt: "desc" },
      take: 5,
      select: {
        id: true,
        status: true,
        matchScore: true,
        appliedAt: true,
        job: {
          select: {
            title: true,
            slug: true,
            company: { select: { name: true } },
          },
        },
      },
    }),
    prisma.job.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 8,
      include: {
        company: { select: { name: true, slug: true } },
        skills: true,
      },
    }),
  ]);

  const primaryResume = profile?.resumes?.[0];
  const candidateSkillSource =
    primaryResume?.extractedSkills?.length > 0
      ? primaryResume.extractedSkills
      : (profile?.skills || []).map((s) => s.name);

  const recommendedJobs = publishedJobs
    .map((job) => {
      const reqSkills = job.skills.filter((s) => s.isRequired).map((s) => s.name);
      const match = calculateSkillMatch({
        resumeSkills: candidateSkillSource,
        requiredSkills: reqSkills,
      });
      return { ...job, matchPercentage: match.matchPercentage };
    })
    .sort((a, b) => (b.matchPercentage ?? -1) - (a.matchPercentage ?? -1))
    .slice(0, 4);

  const completion = profile?.profileCompletion ?? 0;

  return (
    <DashboardShell
      user={user}
      title={`Welcome back, ${user.name.split(" ")[0]}`}
      subtitle="Track your applications, manage resumes, and compare your skills against open roles."
      actions={
        <Link href="/candidate/jobs">
          <Button size="sm">
            <Briefcase className="h-4 w-4" /> Find Jobs
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Profile Completion Banner */}
        <Card>
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Profile Completion</p>
                <span className="text-sm font-bold text-primary">{completion}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${completion}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {completion < 100
                  ? "Add your skills, education, projects, and a primary PDF/DOCX resume to reach 100%."
                  : "Your profile is complete and ready for recruiters."}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link href="/candidate/profile">
                <Button variant="outline" size="sm">Edit Profile</Button>
              </Link>
              <Link href="/candidate/resumes">
                <Button size="sm">
                  <FileText className="h-4 w-4" /> Manage Resumes
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="Applications" value={totalApplications} icon={ClipboardList} />
          <StatCard title="Under Review" value={underReviewCount} icon={Clock} accent="warning" />
          <StatCard title="Shortlisted" value={shortlistedCount} icon={CheckCircle2} accent="success" />
          <StatCard title="Interviews" value={interviewCount} icon={CalendarCheck} accent="primary" />
          <StatCard title="Saved Jobs" value={savedJobsCount} icon={Bookmark} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Applications */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Applications</CardTitle>
              <Link href="/candidate/applications" className="text-xs font-medium text-primary hover:underline">
                View All →
              </Link>
            </CardHeader>
            <CardContent>
              {recentApplications.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No applications submitted yet.{" "}
                  <Link href="/candidate/jobs" className="text-primary font-medium hover:underline">
                    Browse jobs
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {recentApplications.map((app) => (
                    <Link
                      key={app.id}
                      href={`/candidate/applications/${app.id}`}
                      className="flex items-center justify-between py-3 hover:bg-muted/40 rounded-lg px-2 -mx-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{app.job.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {app.job.company.name} · Applied {formatDate(app.appliedAt)}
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

          {/* Recommended Jobs based on Deterministic Skill Match */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Skill-Matched Openings
              </CardTitle>
              <Link href="/candidate/jobs" className="text-xs font-medium text-primary hover:underline">
                Explore All →
              </Link>
            </CardHeader>
            <CardContent>
              {recommendedJobs.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No published jobs available right now.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {recommendedJobs.map((job) => (
                    <Link
                      key={job.id}
                      href={`/jobs/${job.slug}`}
                      className="flex items-center justify-between py-3 hover:bg-muted/40 rounded-lg px-2 -mx-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{job.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {job.company.name} · {job.location}
                        </p>
                      </div>
                      <Badge
                        variant={
                          job.matchPercentage >= 70
                            ? "success"
                            : job.matchPercentage >= 40
                              ? "warning"
                              : "default"
                        }
                        className="shrink-0"
                      >
                        {job.matchPercentage !== null ? `${job.matchPercentage}% match` : "Open"}
                      </Badge>
                    </Link>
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
