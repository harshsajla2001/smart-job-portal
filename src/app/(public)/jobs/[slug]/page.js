import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  MapPin,
} from "lucide-react";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { formatJobRecord } from "@/services/jobs/index.js";
import {
  EMPLOYMENT_TYPE_LABELS,
  WORK_MODE_LABELS,
  formatDate,
  formatSalaryRange,
} from "@/lib/utils.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { SkillBadge } from "@/components/ui/skill-badge.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { JobDetailActions } from "@/components/jobs/job-detail-actions.jsx";

export const dynamic = "force-dynamic";

export default async function JobDetailPage({ params }) {
  const { slug } = await params;
  const user = await getSessionUser();

  const jobRaw = await prisma.job.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: {
      company: true,
      skills: true,
      _count: { select: { applications: true } },
    },
  });

  if (!jobRaw) {
    notFound();
  }

  // Increment view count softly
  prisma.job
    .update({ where: { id: jobRaw.id }, data: { viewsCount: { increment: 1 } } })
    .catch(() => {});

  const job = formatJobRecord(jobRaw);

  let resumes = [];
  let initialSaved = false;
  let existingApplicationId = null;

  if (user?.role === "CANDIDATE" && user.candidateProfile?.id) {
    const [resumesList, savedRow, appRow] = await Promise.all([
      prisma.resume.findMany({
        where: { candidateId: user.candidateProfile.id },
        orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          title: true,
          originalFilename: true,
          version: true,
          isPrimary: true,
        },
      }),
      prisma.savedJob.findUnique({
        where: {
          candidateId_jobId: {
            candidateId: user.candidateProfile.id,
            jobId: job.id,
          },
        },
      }),
      prisma.application.findUnique({
        where: {
          candidateId_jobId: {
            candidateId: user.candidateProfile.id,
            jobId: job.id,
          },
        },
        select: { id: true },
      }),
    ]);

    resumes = resumesList;
    initialSaved = Boolean(savedRow);
    existingApplicationId = appRow?.id || null;
  }

  return (
    <div className="container-page py-8 space-y-6">
      <Link
        href="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Job Search
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-border bg-primary/10 text-lg font-bold text-primary">
                    {job.company?.name?.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                        {job.title}
                      </h1>
                      <StatusBadge status={job.status} />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <Link
                        href={`/companies/${job.company?.slug}`}
                        className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        {job.company?.name}
                        {job.company?.isVerified && <CheckCircle2 className="h-4 w-4" />}
                      </Link>
                      <span>·</span>
                      <span>{job.category}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-border bg-muted/40 p-4 text-xs">
                <div className="space-y-1">
                  <p className="text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> Location
                  </p>
                  <p className="font-semibold text-foreground">{job.location}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5" /> Work Mode &amp; Type
                  </p>
                  <p className="font-semibold text-foreground">
                    {WORK_MODE_LABELS[job.workMode]} · {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> Experience
                  </p>
                  <p className="font-semibold text-foreground">
                    {job.experienceMin}
                    {job.experienceMax ? `–${job.experienceMax}` : "+"} years
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Salary
                  </p>
                  <p className="font-semibold text-foreground">
                    {formatSalaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency)}
                  </p>
                </div>
              </div>

              <JobDetailActions
                job={job}
                user={user}
                resumes={resumes}
                initialSaved={initialSaved}
                existingApplicationId={existingApplicationId}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Job Description</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 text-sm leading-relaxed text-foreground/90">
              <div className="whitespace-pre-line">{job.description}</div>

              {job.responsibilities && (
                <div>
                  <h3 className="text-base font-semibold text-foreground mb-2">
                    Key Responsibilities
                  </h3>
                  <div className="whitespace-pre-line text-muted-foreground">
                    {job.responsibilities}
                  </div>
                </div>
              )}

              <div className="space-y-3 border-t border-border pt-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2">
                    Required Skills ({job.requiredSkills.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {job.requiredSkills.map((s) => (
                      <SkillBadge key={s} skill={s} type="required" />
                    ))}
                  </div>
                </div>

                {job.preferredSkills.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                      Preferred Skills (Nice to Have)
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {job.preferredSkills.map((s) => (
                        <SkillBadge key={s} skill={s} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar: Company Overview & Dates */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-4 w-4 text-primary" />
                About {job.company?.name}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-muted-foreground leading-relaxed">
                {job.company?.description || "Verified hiring organization on SmartHire."}
              </p>
              <div className="space-y-1.5 text-xs text-muted-foreground pt-2 border-t border-border">
                {job.company?.industry && (
                  <p>
                    <strong className="text-foreground">Industry:</strong> {job.company.industry}
                  </p>
                )}
                {job.company?.size && (
                  <p>
                    <strong className="text-foreground">Company Size:</strong> {job.company.size}
                  </p>
                )}
                {job.company?.location && (
                  <p>
                    <strong className="text-foreground">Headquarters:</strong> {job.company.location}
                  </p>
                )}
                {job.company?.website && (
                  <p className="flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5" />
                    <a
                      href={job.company.website}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline truncate"
                    >
                      {job.company.website}
                    </a>
                  </p>
                )}
              </div>
              <Link href={`/companies/${job.company?.slug}`} className="block pt-2">
                <Badge variant="outline" className="w-full justify-center py-1.5 hover:bg-muted">
                  View Company Profile &amp; Open Roles
                </Badge>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-2 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Published Date</span>
                <span className="font-medium text-foreground">
                  {formatDate(job.publishedAt || job.createdAt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Application Deadline</span>
                <span className="font-medium text-foreground">
                  {job.expiresAt ? formatDate(job.expiresAt) : "Open until filled"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total Applicants</span>
                <span className="font-medium text-foreground">{job.applicationsCount}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
