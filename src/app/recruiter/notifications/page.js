import { getSessionUser } from "@/lib/auth.js";
import { getUserNotifications } from "@/services/notifications/index.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { NotificationsClient } from "@/components/layout/notifications-client.jsx";

export const dynamic = "force-dynamic";

export default async function RecruiterNotificationsPage() {
  const user = await getSessionUser();
  const { items } = await getUserNotifications(user.id, { limit: 40 });

  return (
    <DashboardShell user={user} title="Notifications" subtitle="New applicants and job moderation alerts.">
      <NotificationsClient initialItems={items} />
    </DashboardShell>
  );
}
