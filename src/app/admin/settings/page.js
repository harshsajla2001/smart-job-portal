import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { AccountSettingsClient } from "@/components/layout/account-settings-client.jsx";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const user = await getSessionUser();

  return (
    <DashboardShell user={user} title="Administrator Settings" subtitle="Manage your admin credentials.">
      <AccountSettingsClient user={user} />
    </DashboardShell>
  );
}
