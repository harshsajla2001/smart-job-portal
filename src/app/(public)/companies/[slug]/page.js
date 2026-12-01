import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Globe, MapPin, Users } from "lucide-react";
import { prisma } from "@/lib/db.js";
import { formatJobRecord } from "@/services/jobs/index.js";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { JobCard } from "@/components/jobs/job-card.jsx";

export const dynamic = "force-dynamic";

export default async function CompanyDetailPage({ params }) {
  const { slug } = await params;

  const company = await prisma.company.findUnique({
    where: { slug },
    include: {
      jobs: {
        where: { status: "PUBLISHED" },
        orderBy: { publishedAt: "desc" },
        include: {
          company: { select: { id: true, name: true, slug: true, logoUrl: true, isVerified: true } },
          skills: true,
          _count: { select: { applications: true } },
        },
      },
    },
  });

  if (!company) notFound();

  const jobs = company.jobs.map(formatJobRecord);

  return (
    <div className="container-page py-8 space-y-8">
      <Link
        href="/companies"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All Companies
      </Link>

      <Card>
        <CardContent className="p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-xl font-bold text-primary">
                {company.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold">{company.name}</h1>
                  {company.isVerified && (
                    <Badge variant="primary">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {company.industry || "Technology"}
                </p>
              </div>
            </div>

            {company.website && (
              <a
                href={company.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-muted"
              >
                <Globe className="h-4 w-4 text-primary" />
                Visit Website
              </a>
            )}
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground">
            {company.description || "No company overview provided yet."}
          </p>

          <div className="flex flex-wrap gap-6 pt-2 text-xs text-muted-foreground">
            {company.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> {company.location}
              </span>
            )}
            {company.size && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" /> {company.size}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-xl font-bold">Open Positions ({jobs.length})</h2>
        {jobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              This company has no open roles at the moment.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
