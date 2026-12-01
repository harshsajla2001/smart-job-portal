import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { parseResumeBuffer, validateResumeFile } from "@/services/resumes/parser.js";
import { getStorageAdapter } from "@/services/storage/index.js";
import { syncCandidateProfileCompletion } from "@/services/candidates/profile-completion.js";

export async function GET(_request, { params }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id } = await params;

    const resume = await prisma.resume.findUnique({ where: { id } });
    if (!resume || resume.candidateId !== user.candidateProfile.id) {
      return fail("Resume not found.", 404);
    }

    return ok({ resume });
  } catch (err) {
    return handleApiError(err, "Failed to load resume.");
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id } = await params;
    const candidateId = user.candidateProfile.id;

    const existing = await prisma.resume.findUnique({ where: { id } });
    if (!existing || existing.candidateId !== candidateId) {
      return fail("Resume not found.", 404);
    }

    const contentType = request.headers.get("content-type") || "";

    // Support replacing the file via multipart/form-data
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const titleInput = String(formData.get("title") || existing.title).trim();

      if (!file || typeof file === "string") {
        return fail("Please select a PDF or DOCX file to replace the resume.", 400);
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const validation = validateResumeFile({
        filename: file.name,
        mimeType: file.type,
        size: file.size,
        buffer,
      });
      if (!validation.valid) return fail(validation.error, 400);

      const storage = getStorageAdapter();
      const { storageKey, storageProvider } = await storage.saveFile(
        buffer,
        validation.fileType.toLowerCase()
      );
      const parseResult = await parseResumeBuffer(buffer, validation.fileType);

      const updated = await prisma.resume.update({
        where: { id },
        data: {
          title: titleInput || existing.title,
          originalFilename: file.name,
          storageKey,
          storageProvider,
          fileType: validation.fileType,
          mimeType: validation.mimeType,
          fileSize: buffer.length,
          extractedText: parseResult.extractedText,
          extractedSkills: parseResult.extractedSkills,
          processingStatus: parseResult.processingStatus,
          processingError: parseResult.processingError,
          version: existing.version + 1,
          analyzedAt: new Date(),
        },
      });

      // Clean up old file asynchronously
      getStorageAdapter(existing.storageProvider)
        .deleteFile(existing.storageKey)
        .catch(() => {});

      return ok({ resume: updated, message: "Resume replaced and re-analyzed." });
    }

    // JSON update: set primary or rename title
    const body = await request.json();
    const updated = await prisma.$transaction(async (tx) => {
      if (body.isPrimary === true) {
        await tx.resume.updateMany({
          where: { candidateId, isPrimary: true },
          data: { isPrimary: false },
        });
      }

      return tx.resume.update({
        where: { id },
        data: {
          title: body.title ? String(body.title).trim() : existing.title,
          isPrimary: body.isPrimary === true ? true : existing.isPrimary,
        },
      });
    });

    return ok({ resume: updated, message: "Resume updated." });
  } catch (err) {
    return handleApiError(err, "Failed to update resume.");
  }
}

export async function DELETE(_request, { params }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id } = await params;
    const candidateId = user.candidateProfile.id;

    const existing = await prisma.resume.findUnique({
      where: { id },
      include: { _count: { select: { applications: true } } },
    });

    if (!existing || existing.candidateId !== candidateId) {
      return fail("Resume not found.", 404);
    }

    if (existing._count.applications > 0) {
      return fail(
        "This resume is attached to submitted job applications and cannot be deleted. You may upload a new version instead.",
        400
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.resume.delete({ where: { id } });

      if (existing.isPrimary) {
        const nextResume = await tx.resume.findFirst({
          where: { candidateId },
          orderBy: { createdAt: "desc" },
        });
        if (nextResume) {
          await tx.resume.update({
            where: { id: nextResume.id },
            data: { isPrimary: true },
          });
        }
      }

      await syncCandidateProfileCompletion(candidateId, tx);
    });

    await getStorageAdapter(existing.storageProvider)
      .deleteFile(existing.storageKey)
      .catch(() => {});

    return ok({ message: "Resume deleted." });
  } catch (err) {
    return handleApiError(err, "Failed to delete resume.");
  }
}
