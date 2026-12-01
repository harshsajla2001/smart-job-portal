import Link from "next/link";
import {
  Briefcase,
  Building2,
  ClipboardList,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { StatCard } from "@/components/ui/stat-card.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { formatDate } from "@/lib/utils.js";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getSessionUser();

  const [
    totalUsers,
    candidateCount,
    recruiterCount,
    suspendedCount,
    totalCompanies,
    totalJobs,
    activeJobs,
    closedJobs,
    totalApplications,
    recentUsers,
    recentJobs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "CANDIDATE" } }),
    prisma.user.count({ where: { role: "RECRUITER" } }),
    prisma.user.count({ where: { accountStatus: "SUSPENDED" } }),
    prisma.company.count(),
    prisma.job.count(),
    prisma.job.count({ where: { status: "PUBLISHED" } }),
    prisma.job.count({ where: { status: { in: ["CLOSED", "MODERATED_CLOSED"] } } }),
    prisma.application.count(),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, name: true, email: true, role: true, accountStatus: true, createdAt: true },
    }),
    prisma.job.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { company: { select: { name: true } }, _count: { select: { applications: true } } },
    }),
  ]);

  return (
    <DashboardShell
      user={user}
      title="Administrator Console"
      subtitle="Monitor platform metrics, manage accounts, moderate listings, and audit actions."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Users" value={totalUsers} subtitle={`${candidateCount} Candidates · ${recruiterCount} Recruiters`} icon={Users} />
          <StatCard title="Companies" value={totalCompanies} icon={Building2} accent="primary" />
          <StatCard title="Active Jobs" value={activeJobs} subtitle={`${totalJobs} total · ${closedJobs} closed`} icon={Briefcase} accent="success" />
          <StatCard title="Applications" value={totalApplications} subtitle={`${suspendedCount} suspended user(s)`} icon={ClipboardList} accent="warning" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-primary" /> Recent Registrations
              </CardTitle>
              <Link href="/admin/users" className="text-xs font-medium text-primary hover:underline">
                Manage Users →
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {recentUsers.map((u) => (
                <Link
                  key={u.id}
                  href={`/admin/users/${u.id}`}
                  className="flex items-center justify-between py-3 hover:bg-muted/40 px-2 -mx-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{u.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {u.email} · {formatDate(u.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="outline">{u.role}</Badge>
                    <StatusBadge status={u.accountStatus} />
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-primary" /> Recent Job Postings
              </CardTitle>
              <Link href="/admin/jobs" className="text-xs font-medium text-primary hover:underline">
                Moderate Jobs →
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {recentJobs.map((j) => (
                <Link
                  key={j.id}
                  href={`/admin/jobs/${j.id}`}
                  className="flex items-center justify-between py-3 hover:bg-muted/40 px-2 -mx-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{j.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {j.company.name} · {j._count.applications} applicant(s)
                    </p>
                  </div>
                  <StatusBadge status={j.status} />
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
