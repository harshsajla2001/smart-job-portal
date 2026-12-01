import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { ProfileEditor } from "@/components/candidates/profile-editor.jsx";

export const dynamic = "force-dynamic";

export default async function CandidateProfilePage() {
  const user = await getSessionUser();

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: user.id },
    include: {
      user: { select: { id: true, name: true, email: true } },
      skills: { orderBy: { name: "asc" } },
      educations: { orderBy: { startDate: "desc" } },
      experiences: { orderBy: { startDate: "desc" } },
      projects: { orderBy: { createdAt: "desc" } },
    },
  });

  return (
    <DashboardShell
      user={user}
      title="My Professional Profile"
      subtitle="Keep your skills, education, experience, and preferences updated."
    >
      <ProfileEditor initialProfile={profile} />
    </DashboardShell>
  );
}
