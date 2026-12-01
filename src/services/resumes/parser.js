import mammoth from "mammoth";
import { extractSkillsFromText } from "../matching/skill-extractor.js";

const PDF_MAGIC = Buffer.from("%PDF-");
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // DOCX is a ZIP container

export const ALLOWED_RESUME_EXTENSIONS = ["pdf", "docx"];
export const ALLOWED_RESUME_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export function getMaxResumeSizeBytes() {
  const mb = Number(process.env.MAX_RESUME_SIZE_MB || "5");
  return (Number.isFinite(mb) && mb > 0 ? mb : 5) * 1024 * 1024;
}

/**
 * Validates file extension, MIME type, size, and magic bytes.
 */
export function validateResumeFile({ filename, mimeType, size, buffer }) {
  if (!filename || !buffer || !Buffer.isBuffer(buffer)) {
    return { valid: false, error: "Invalid file payload." };
  }

  if (size <= 0 || buffer.length === 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }

  const maxBytes = getMaxResumeSizeBytes();
  if (size > maxBytes || buffer.length > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return { valid: false, error: `File exceeds maximum allowed size of ${maxMb} MB.` };
  }

  const ext = filename.split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_RESUME_EXTENSIONS.includes(ext)) {
    return { valid: false, error: "Unsupported file format. Only PDF and DOCX files are allowed." };
  }

  if (mimeType && !ALLOWED_RESUME_MIME_TYPES.includes(mimeType) && mimeType !== "application/octet-stream") {
    return { valid: false, error: "Invalid file MIME type. Only PDF and DOCX are supported." };
  }

  if (ext === "pdf") {
    const header = buffer.subarray(0, 5);
    if (!header.equals(PDF_MAGIC)) {
      return { valid: false, error: "File content does not match a valid PDF header." };
    }
    return { valid: true, fileType: "PDF", mimeType: "application/pdf" };
  }

  if (ext === "docx") {
    const header = buffer.subarray(0, 4);
    if (!header.equals(ZIP_MAGIC)) {
      return { valid: false, error: "File content does not match a valid DOCX archive." };
    }
    return {
      valid: true,
      fileType: "DOCX",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
  }

  return { valid: false, error: "Unsupported file type." };
}

/**
 * Extracts text from PDF or DOCX buffer and runs deterministic skill extraction.
 * Never silently reports COMPLETED if text extraction fails or produces no readable text.
 */
export async function parseResumeBuffer(buffer, fileType) {
  try {
    let rawText = "";

    if (fileType === "PDF") {
      // Import internal parser to avoid pdf-parse's index.js test-file side effect
      const pdfParseModule = await import("pdf-parse/lib/pdf-parse.js");
      const pdfParse = pdfParseModule.default || pdfParseModule;
      const parsed = await pdfParse(buffer);
      rawText = parsed?.text || "";
    } else if (fileType === "DOCX") {
      const result = await mammoth.extractRawText({ buffer });
      rawText = result?.value || "";
    } else {
      return {
        processingStatus: "FAILED",
        extractedText: null,
        extractedSkills: [],
        processingError: `Unsupported file type: ${fileType}`,
      };
    }

    const cleanedText = rawText
      .replace(/\u0000/g, "")
      .replace(/\r\n/g, "\n")
      .trim();

    if (!cleanedText || cleanedText.length < 10) {
      return {
        processingStatus: "NO_TEXT_FOUND",
        extractedText: cleanedText || null,
        extractedSkills: [],
        processingError:
          "No readable text could be extracted. If this is a scanned image PDF, please upload a text-based PDF or DOCX.",
      };
    }

    const extractedSkills = extractSkillsFromText(cleanedText);

    return {
      processingStatus: "COMPLETED",
      extractedText: cleanedText,
      extractedSkills,
      processingError: null,
    };
  } catch (err) {
    return {
      processingStatus: "FAILED",
      extractedText: null,
      extractedSkills: [],
      processingError: err?.message ? `Parsing error: ${err.message}` : "Failed to parse resume file.",
    };
  }
}
