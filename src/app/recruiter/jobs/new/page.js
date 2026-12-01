import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { JobForm } from "@/components/recruiter/job-form.jsx";

export const dynamic = "force-dynamic";

export default async function RecruiterNewJobPage() {
  const user = await getSessionUser();
  return (
    <DashboardShell
      user={user}
      title="Post a New Job"
      subtitle="Define required skills clearly so candidates receive accurate skill match scores."
    >
      <JobForm />
    </DashboardShell>
  );
}
