import { prisma } from "@/lib/db.js";
import { created, fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { parseResumeBuffer, validateResumeFile } from "@/services/resumes/parser.js";
import { getStorageAdapter } from "@/services/storage/index.js";
import { syncCandidateProfileCompletion } from "@/services/candidates/profile-completion.js";

export async function GET() {
  try {
    const user = await requireRole("CANDIDATE");
    const resumes = await prisma.resume.findMany({
      where: { candidateId: user.candidateProfile.id },
      orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        originalFilename: true,
        fileType: true,
        mimeType: true,
        fileSize: true,
        extractedSkills: true,
        processingStatus: true,
        processingError: true,
        version: true,
        isPrimary: true,
        analyzedAt: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { applications: true } },
      },
    });

    return ok({ resumes });
  } catch (err) {
    return handleApiError(err, "Failed to load resumes.");
  }
}

export async function POST(request) {
  try {
    const user = await requireRole("CANDIDATE");
    const candidateId = user.candidateProfile.id;

    const formData = await request.formData();
    const file = formData.get("file");
    const titleInput = String(formData.get("title") || "").trim();
    const setPrimary = String(formData.get("isPrimary") || "false") === "true";

    if (!file || typeof file === "string") {
      return fail("Please select a PDF or DOCX resume file to upload.", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const validation = validateResumeFile({
      filename: file.name,
      mimeType: file.type,
      size: file.size,
      buffer,
    });

    if (!validation.valid) {
      return fail(validation.error, 400);
    }

    const storage = getStorageAdapter();
    const ext = validation.fileType.toLowerCase();
    const { storageKey, storageProvider } = await storage.saveFile(buffer, ext);

    const parseResult = await parseResumeBuffer(buffer, validation.fileType);

    const existingCount = await prisma.resume.count({ where: { candidateId } });
    const shouldBePrimary = setPrimary || existingCount === 0;

    const resume = await prisma.$transaction(async (tx) => {
      if (shouldBePrimary) {
        await tx.resume.updateMany({
          where: { candidateId, isPrimary: true },
          data: { isPrimary: false },
        });
      }

      const createdResume = await tx.resume.create({
        data: {
          candidateId,
          title: titleInput || file.name.replace(/\.(pdf|docx)$/i, ""),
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
          version: existingCount + 1,
          isPrimary: shouldBePrimary,
          analyzedAt: new Date(),
        },
      });

      await syncCandidateProfileCompletion(candidateId, tx);
      return createdResume;
    });

    return created({
      resume,
      message:
        parseResult.processingStatus === "COMPLETED"
          ? `Resume uploaded and analyzed (${parseResult.extractedSkills.length} skills detected).`
          : "Resume uploaded, but text extraction encountered an issue.",
    });
  } catch (err) {
    return handleApiError(err, "Failed to upload resume.");
  }
}
