import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db.js";
import { getSessionUser } from "@/lib/auth.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { formatDate } from "@/lib/utils.js";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({ params }) {
  const admin = await getSessionUser();
  const { id } = await params;

  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      accountStatus: true,
      emailVerified: true,
      lastLoginAt: true,
      createdAt: true,
      candidateProfile: {
        include: {
          skills: true,
          _count: { select: { applications: true, resumes: true } },
        },
      },
      recruiterProfile: {
        include: {
          company: true,
          _count: { select: { jobs: true } },
        },
      },
    },
  });

  if (!target) notFound();

  return (
    <DashboardShell user={admin} title={target.name} subtitle={target.email}>
      <div className="space-y-6 max-w-3xl">
        <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Users
        </Link>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Account Summary</CardTitle>
            <div className="flex gap-2">
              <Badge variant="outline">{target.role}</Badge>
              <StatusBadge status={target.accountStatus} />
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p><strong>Email:</strong> {target.email}</p>
            <p><strong>Email Verified:</strong> {target.emailVerified ? "Yes" : "No"}</p>
            <p><strong>Joined:</strong> {formatDate(target.createdAt)}</p>
            <p><strong>Last Login:</strong> {formatDate(target.lastLoginAt)}</p>

            {target.candidateProfile && (
              <div className="border-t border-border pt-3 space-y-1">
                <p><strong>Candidate Headline:</strong> {target.candidateProfile.headline || "—"}</p>
                <p><strong>Profile Completion:</strong> {target.candidateProfile.profileCompletion}%</p>
                <p><strong>Resumes Uploaded:</strong> {target.candidateProfile._count.resumes}</p>
                <p><strong>Applications Submitted:</strong> {target.candidateProfile._count.applications}</p>
              </div>
            )}

            {target.recruiterProfile && (
              <div className="border-t border-border pt-3 space-y-1">
                <p><strong>Company:</strong> {target.recruiterProfile.company.name}</p>
                <p><strong>Designation:</strong> {target.recruiterProfile.designation || "—"}</p>
                <p><strong>Jobs Posted:</strong> {target.recruiterProfile._count.jobs}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
