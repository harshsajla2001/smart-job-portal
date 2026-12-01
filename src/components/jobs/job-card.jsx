import Link from "next/link";
import { MapPin, Briefcase, Clock, Building2, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { SkillBadge } from "@/components/ui/skill-badge.jsx";
import {
  EMPLOYMENT_TYPE_LABELS,
  WORK_MODE_LABELS,
  formatDate,
  formatSalaryRange,
} from "@/lib/utils.js";

export function JobCard({ job, hrefPrefix = "/jobs" }) {
  const reqSkills = job.requiredSkills || [];
  const displayedSkills = reqSkills.slice(0, 4);
  const extraCount = Math.max(0, reqSkills.length - 4);

  return (
    <Card className="group flex flex-col justify-between transition-all hover:border-primary/40 hover:shadow-card">
      <CardContent className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-primary/5 font-bold text-primary">
                {job.company?.name?.slice(0, 2).toUpperCase() || <Building2 className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <Link
                  href={`${hrefPrefix}/${job.slug}`}
                  className="block truncate text-base font-semibold text-foreground group-hover:text-primary transition-colors"
                >
                  {job.title}
                </Link>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="truncate font-medium">{job.company?.name}</span>
                  {job.company?.isVerified && (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                  )}
                </div>
              </div>
            </div>
            <Badge variant="primary" className="shrink-0">
              {WORK_MODE_LABELS[job.workMode] || job.workMode}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {job.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5" />
              {EMPLOYMENT_TYPE_LABELS[job.employmentType] || job.employmentType}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {job.experienceMin}
              {job.experienceMax ? `–${job.experienceMax}` : "+"} yrs
            </span>
          </div>

          {displayedSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {displayedSkills.map((skill) => (
                <SkillBadge key={skill} skill={skill} />
              ))}
              {extraCount > 0 && <Badge variant="outline">+{extraCount} more</Badge>}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
          <span className="font-semibold text-foreground">
            {formatSalaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency)}
          </span>
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground">
              {formatDate(job.publishedAt || job.createdAt)}
            </span>
            <Link
              href={`${hrefPrefix}/${job.slug}`}
              className="font-semibold text-primary hover:underline"
            >
              Details →
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
