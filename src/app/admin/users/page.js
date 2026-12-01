import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { AdminUsersClient } from "@/components/admin/admin-users-client.jsx";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const user = await getSessionUser();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      accountStatus: true,
      createdAt: true,
    },
  });

  return (
    <DashboardShell
      user={user}
      title="User & Recruiter Management"
      subtitle="Search accounts, inspect roles, and suspend or reactivate access."
    >
      <AdminUsersClient initialUsers={users} currentAdminId={user.id} />
    </DashboardShell>
  );
}
