import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { AdminCompaniesClient } from "@/components/admin/admin-companies-client.jsx";

export const dynamic = "force-dynamic";

export default async function AdminCompaniesPage() {
  const user = await getSessionUser();
  const companies = await prisma.company.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { jobs: true, recruiters: true } } },
  });

  return (
    <DashboardShell user={user} title="Companies" subtitle="Verify employer profiles on the platform.">
      <AdminCompaniesClient initialCompanies={companies} />
    </DashboardShell>
  );
}
