import { NextResponse } from "next/server";
import { prisma } from "@/lib/db.js";
import { fail, handleApiError } from "@/lib/api-response.js";
import { requireAuth } from "@/lib/permissions.js";
import { getStorageAdapter } from "@/services/storage/index.js";

export async function GET(_request, { params }) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const resume = await prisma.resume.findUnique({
      where: { id },
      include: {
        candidate: { select: { userId: true } },
      },
    });

    if (!resume) {
      return fail("Resume not found.", 404);
    }

    let authorized = false;

    if (user.role === "ADMIN") {
      authorized = true;
    } else if (user.role === "CANDIDATE" && resume.candidate.userId === user.id) {
      authorized = true;
    } else if (user.role === "RECRUITER" && user.recruiterProfile?.id) {
      // Recruiter can access resume ONLY if the candidate applied to one of the recruiter's jobs with this resume
      const applicationExists = await prisma.application.findFirst({
        where: {
          resumeId: resume.id,
          job: { recruiterId: user.recruiterProfile.id },
        },
        select: { id: true },
      });
      authorized = Boolean(applicationExists);
    }

    if (!authorized) {
      return fail("Forbidden: you are not authorized to access this resume.", 403);
    }

    const storage = getStorageAdapter(resume.storageProvider);
    const fileBuffer = await storage.readFile(resume.storageKey);

    const safeFilename = resume.originalFilename.replace(/[^a-zA-Z0-9._-]/g, "_");
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": resume.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    if (err?.code === "ENOENT") {
      return fail("Resume file was not found in storage.", 404);
    }
    return handleApiError(err, "Failed to download resume.");
  }
}
