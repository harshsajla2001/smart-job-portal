import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { AccountSettingsClient } from "@/components/layout/account-settings-client.jsx";

export const dynamic = "force-dynamic";

export default async function CandidateSettingsPage() {
  const user = await getSessionUser();

  return (
    <DashboardShell user={user} title="Account Settings" subtitle="Manage password and email verification.">
      <AccountSettingsClient user={user} />
    </DashboardShell>
  );
}
