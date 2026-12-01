import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { EmptyState } from "@/components/ui/empty-state.jsx";
import { APPLICATION_STATUS_LABELS, formatDate } from "@/lib/utils.js";

export const dynamic = "force-dynamic";

export default async function CandidateApplicationsPage({ searchParams }) {
  const user = await getSessionUser();
  const sp = await searchParams;
  const statusFilter = sp.status || "ALL";

  const where = { candidateId: user.candidateProfile.id };
  if (statusFilter !== "ALL") where.status = statusFilter;

  const applications = await prisma.application.findMany({
    where,
    orderBy: { appliedAt: "desc" },
    select: {
      id: true,
      status: true,
      matchScore: true,
      appliedAt: true,
      job: {
        select: {
          title: true,
          slug: true,
          status: true,
          company: { select: { name: true } },
        },
      },
      resume: {
        select: { title: true, originalFilename: true },
      },
    },
  });

  const statuses = ["ALL", ...Object.keys(APPLICATION_STATUS_LABELS)];

  return (
    <DashboardShell
      user={user}
      title="My Applications"
      subtitle="Track every submitted application, attached resume, and recruiter status update."
    >
      <div className="space-y-5">
        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {statuses.map((st) => {
            const active = statusFilter === st;
            return (
              <Link
                key={st}
                href={st === "ALL" ? "/candidate/applications" : `/candidate/applications?status=${st}`}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-muted"
                }`}
              >
                {st === "ALL" ? "All Statuses" : APPLICATION_STATUS_LABELS[st]}
              </Link>
            );
          })}
        </div>

        {applications.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No applications found"
            description="No applications match the selected status filter."
            action={
              <Link href="/candidate/jobs">
                <Button>Find Jobs to Apply</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {applications.map((app) => (
              <Card key={app.id} className="hover:border-primary/40 transition-colors">
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/candidate/applications/${app.id}`}
                        className="text-base font-semibold hover:text-primary"
                      >
                        {app.job.title}
                      </Link>
                      <StatusBadge status={app.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {app.job.company.name} · Applied {formatDate(app.appliedAt)} · Resume:{" "}
                      <span className="text-foreground font-medium">{app.resume.title}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {app.matchScore !== null && (
                      <Badge variant="outline">{app.matchScore}% match</Badge>
                    )}
                    <Link href={`/candidate/applications/${app.id}`}>
                      <Button variant="outline" size="sm">View Timeline</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
