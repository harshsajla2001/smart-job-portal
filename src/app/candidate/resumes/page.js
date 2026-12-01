import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { ResumeManager } from "@/components/resumes/resume-manager.jsx";

export const dynamic = "force-dynamic";

export default async function CandidateResumesPage() {
  const user = await getSessionUser();

  const resumes = await prisma.resume.findMany({
    where: { candidateId: user.candidateProfile.id },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      title: true,
      originalFilename: true,
      fileType: true,
      fileSize: true,
      extractedSkills: true,
      processingStatus: true,
      processingError: true,
      version: true,
      isPrimary: true,
      analyzedAt: true,
      createdAt: true,
    },
  });

  return (
    <DashboardShell
      user={user}
      title="Resumes & Extracted Skills"
      subtitle="Upload multiple versions, set your primary CV, and inspect extracted skills."
    >
      <ResumeManager initialResumes={resumes} />
    </DashboardShell>
  );
}
