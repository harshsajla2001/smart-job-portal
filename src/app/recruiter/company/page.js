import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { CompanyProfileForm } from "@/components/recruiter/company-profile-form.jsx";

export const dynamic = "force-dynamic";

export default async function RecruiterCompanyPage() {
  const user = await getSessionUser();
  const recruiter = await prisma.recruiterProfile.findUnique({
    where: { id: user.recruiterProfile.id },
    include: { company: true },
  });

  return (
    <DashboardShell
      user={user}
      title="Company Profile"
      subtitle="Maintain your organization's public profile and recruiter details."
    >
      <CompanyProfileForm company={recruiter?.company} recruiter={recruiter} />
    </DashboardShell>
  );
}
