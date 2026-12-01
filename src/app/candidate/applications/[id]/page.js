import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, FileText } from "lucide-react";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { canCandidateWithdraw } from "@/services/applications/status-transitions.js";
import { calculateSkillMatch } from "@/services/matching/matcher.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { MatchScoreCard } from "@/components/resumes/match-score-card.jsx";
import { CandidateApplicationActions } from "@/components/applications/candidate-application-actions.jsx";
import { APPLICATION_STATUS_LABELS, formatDate } from "@/lib/utils.js";

export const dynamic = "force-dynamic";

export default async function CandidateApplicationDetailPage({ params }) {
  const user = await getSessionUser();
  const { id } = await params;

  const application = await prisma.application.findUnique({
    where: { id },
    select: {
      id: true,
      candidateId: true,
      status: true,
      coverLetter: true,
      appliedAt: true,
      // recruiterNotes explicitly excluded for candidate privacy
      job: {
        include: {
          company: true,
          skills: true,
        },
      },
      resume: true,
      statusHistory: {
        orderBy: { createdAt: "desc" },
        include: { changedBy: { select: { name: true, role: true } } },
      },
    },
  });

  if (!application || application.candidateId !== user.candidateProfile.id) {
    notFound();
  }

  const requiredSkills = application.job.skills.filter((s) => s.isRequired).map((s) => s.name);
  const preferredSkills = application.job.skills.filter((s) => !s.isRequired).map((s) => s.name);
  const match = calculateSkillMatch({
    resumeSkills: Array.isArray(application.resume.extractedSkills)
      ? application.resume.extractedSkills
      : [],
    requiredSkills,
    preferredSkills,
  });

  return (
    <DashboardShell
      user={user}
      title={application.job.title}
      subtitle={`Application at ${application.job.company.name}`}
      actions={
        <CandidateApplicationActions
          applicationId={application.id}
          canWithdraw={canCandidateWithdraw(application.status)}
        />
      }
    >
      <div className="space-y-6">
        <Link
          href="/candidate/applications"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Applications
        </Link>

        <Card>
          <CardContent className="p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold">{application.job.title}</h2>
                <StatusBadge status={application.status} />
              </div>
              <p className="text-sm text-muted-foreground">
                {application.job.company.name} · {application.job.location} · Applied on{" "}
                {formatDate(application.appliedAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link href={`/jobs/${application.job.slug}`}>
                <Button variant="outline" size="sm">View Job Posting</Button>
              </Link>
              <a href={`/api/resumes/${application.resume.id}/download`}>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4" /> Resume ({application.resume.fileType})
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MatchScoreCard match={match} title="Submitted Resume Skill Match" />

          {/* Status Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>Application Status Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="relative border-l border-border ml-3 space-y-5 pl-6">
                {application.statusHistory.map((h) => (
                  <li key={h.id} className="relative">
                    <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-primary bg-card" />
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">
                        {APPLICATION_STATUS_LABELS[h.newStatus] || h.newStatus}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        · {formatDate(h.createdAt)}
                      </span>
                    </div>
                    {h.note && <p className="mt-0.5 text-xs text-muted-foreground">{h.note}</p>}
                  </li>
                ))}
              </ol>

              {application.coverLetter && (
                <div className="mt-6 border-t border-border pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" /> Your Cover Letter
                  </p>
                  <p className="text-sm whitespace-pre-line text-foreground/90">
                    {application.coverLetter}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
