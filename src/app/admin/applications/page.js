import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { formatDate } from "@/lib/utils.js";

export const dynamic = "force-dynamic";

export default async function AdminApplicationsPage() {
  const user = await getSessionUser();
  const applications = await prisma.application.findMany({
    orderBy: { appliedAt: "desc" },
    take: 50,
    include: {
      candidate: { include: { user: { select: { name: true, email: true } } } },
      job: { select: { title: true, company: { select: { name: true } } } },
    },
  });

  return (
    <DashboardShell
      user={user}
      title="Platform Applications"
      subtitle="Monitor candidate applications across all companies."
    >
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Job &amp; Company</th>
                <th className="px-4 py-3">Match</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Applied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {applications.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{a.candidate.user.name}</p>
                    <p className="text-xs text-muted-foreground">{a.candidate.user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{a.job.title}</p>
                    <p className="text-xs text-muted-foreground">{a.job.company.name}</p>
                  </td>
                  <td className="px-4 py-3">
                    {a.matchScore !== null ? <Badge variant="outline">{a.matchScore}%</Badge> : "—"}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(a.appliedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
