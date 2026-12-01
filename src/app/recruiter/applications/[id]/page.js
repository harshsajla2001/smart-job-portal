import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { evaluateResumeAgainstJob } from "@/services/matching/match-service.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Button } from "@/components/ui/button.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { SkillBadge } from "@/components/ui/skill-badge.jsx";
import { MatchScoreCard } from "@/components/resumes/match-score-card.jsx";
import { ApplicantReviewPanel } from "@/components/recruiter/applicant-review-panel.jsx";
import { APPLICATION_STATUS_LABELS, formatDate } from "@/lib/utils.js";

export const dynamic = "force-dynamic";

export default async function RecruiterApplicationReviewPage({ params }) {
  const user = await getSessionUser();
  const { id } = await params;

  const application = await prisma.application.findUnique({
    where: { id },
    include: {
      job: { include: { skills: true, company: true } },
      resume: true,
      candidate: {
        include: {
          user: { select: { id: true, name: true, email: true } },
          skills: true,
          educations: { orderBy: { startDate: "desc" } },
          experiences: { orderBy: { startDate: "desc" } },
          projects: { orderBy: { createdAt: "desc" } },
        },
      },
      statusHistory: {
        orderBy: { createdAt: "desc" },
        include: { changedBy: { select: { name: true, role: true } } },
      },
    },
  });

  if (!application || application.job.recruiterId !== user.recruiterProfile.id) {
    notFound();
  }

  const liveMatch = await evaluateResumeAgainstJob({
    resume: application.resume,
    job: application.job,
    persist: true,
  });

  const c = application.candidate;

  return (
    <DashboardShell
      user={user}
      title={`Review: ${c.user.name}`}
      subtitle={`Applied for ${application.job.title} on ${formatDate(application.appliedAt)}`}
      actions={
        <a href={`/api/resumes/${application.resume.id}/download`}>
          <Button size="sm">
            <Download className="h-4 w-4" /> Download Resume ({application.resume.fileType})
          </Button>
        </a>
      }
    >
      <div className="space-y-6">
        <Link
          href={`/recruiter/jobs/${application.job.id}/applicants`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Applicants for {application.job.title}
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 cols: Candidate Profile + Resume Match */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-xl font-bold">{c.user.name}</h2>
                      <StatusBadge status={application.status} />
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {c.headline || "Candidate"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {c.linkedinUrl && (
                      <a href={c.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 hover:bg-muted">
                        LinkedIn <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {c.githubUrl && (
                      <a href={c.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 hover:bg-muted">
                        GitHub <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {c.user.email}</span>
                  {c.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {c.phone}</span>}
                  {c.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {c.location}</span>}
                </div>

                {c.summary && <p className="text-sm leading-relaxed text-foreground/90">{c.summary}</p>}

                {application.coverLetter && (
                  <div className="rounded-xl border border-border bg-muted/40 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Cover Letter
                    </p>
                    <p className="text-sm whitespace-pre-line">{application.coverLetter}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <MatchScoreCard match={liveMatch} title="Resume vs Job Requirement Match" />

            {/* Candidate Background Details */}
            <Card>
              <CardHeader>
                <CardTitle>Candidate Background &amp; Profile Skills</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                    Profile Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {c.skills.map((s) => (
                      <SkillBadge key={s.id} skill={s.name} type="required" />
                    ))}
                  </div>
                </div>

                {c.experiences.length > 0 && (
                  <div className="border-t border-border pt-4 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Experience
                    </p>
                    {c.experiences.map((exp) => (
                      <div key={exp.id}>
                        <p className="font-semibold">{exp.role} · {exp.company}</p>
                        <p className="text-xs text-muted-foreground">{exp.startDate} – {exp.isCurrent ? "Present" : exp.endDate || "—"}</p>
                        {exp.description && <p className="mt-1 text-xs text-muted-foreground">{exp.description}</p>}
                      </div>
                    ))}
                  </div>
                )}

                {c.educations.length > 0 && (
                  <div className="border-t border-border pt-4 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Education
                    </p>
                    {c.educations.map((edu) => (
                      <div key={edu.id}>
                        <p className="font-semibold">{edu.degree}{edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ""}</p>
                        <p className="text-xs text-muted-foreground">{edu.institution} ({edu.startDate} – {edu.isCurrent ? "Present" : edu.endDate || "—"})</p>
                      </div>
                    ))}
                  </div>
                )}

                {c.projects.length > 0 && (
                  <div className="border-t border-border pt-4 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Projects
                    </p>
                    {c.projects.map((p) => (
                      <div key={p.id}>
                        <p className="font-semibold">{p.name}</p>
                        {p.description && <p className="text-xs text-muted-foreground">{p.description}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right col: Status Controls + Timeline */}
          <div className="space-y-6">
            <ApplicantReviewPanel
              applicationId={application.id}
              initialStatus={application.status}
              initialNotes={application.recruiterNotes}
            />

            <Card>
              <CardHeader>
                <CardTitle>Application History</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="relative border-l border-border ml-2.5 space-y-4 pl-5">
                  {application.statusHistory.map((h) => (
                    <li key={h.id} className="relative">
                      <span className="absolute -left-[25px] top-1 h-3 w-3 rounded-full bg-primary" />
                      <p className="text-xs font-semibold">
                        {APPLICATION_STATUS_LABELS[h.newStatus] || h.newStatus}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDate(h.createdAt)} · by {h.changedBy?.name}
                      </p>
                      {h.note && <p className="mt-0.5 text-xs text-muted-foreground">{h.note}</p>}
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
