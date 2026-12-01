import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { validateResumeFile, parseResumeBuffer } from "@/services/resumes/parser.js";

describe("Resume File Validation & Parsing", () => {
  it("rejects unsupported extensions and mismatched file headers", () => {
    const exeBuffer = Buffer.from("MZfake-exe-content");
    const res1 = validateResumeFile({
      filename: "malware.exe",
      mimeType: "application/octet-stream",
      size: exeBuffer.length,
      buffer: exeBuffer,
    });
    expect(res1.valid).toBe(false);

    const fakePdf = Buffer.from("NOT_A_PDF_HEADER");
    const res2 = validateResumeFile({
      filename: "fake.pdf",
      mimeType: "application/pdf",
      size: fakePdf.length,
      buffer: fakePdf,
    });
    expect(res2.valid).toBe(false);
  });

  it("rejects empty files and oversized files", () => {
    const emptyRes = validateResumeFile({
      filename: "empty.pdf",
      mimeType: "application/pdf",
      size: 0,
      buffer: Buffer.alloc(0),
    });
    expect(emptyRes.valid).toBe(false);

    const bigBuffer = Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(6 * 1024 * 1024)]);
    const bigRes = validateResumeFile({
      filename: "huge.pdf",
      mimeType: "application/pdf",
      size: bigBuffer.length,
      buffer: bigBuffer,
    });
    expect(bigRes.valid).toBe(false);
  });

  it("extracts readable text and normalized skills from a valid PDF document", async () => {
    const pdfPath = path.resolve(process.cwd(), "docs/PROJECT_SYNOPSIS.pdf");
    const pdfBuf = fs.readFileSync(pdfPath);

    const val = validateResumeFile({
      filename: "PROJECT_SYNOPSIS.pdf",
      mimeType: "application/pdf",
      size: pdfBuf.length,
      buffer: pdfBuf,
    });
    expect(val.valid).toBe(true);
    expect(val.fileType).toBe("PDF");

    const parsed = await parseResumeBuffer(pdfBuf, "PDF");
    expect(parsed.processingStatus).toBe("COMPLETED");
    expect(parsed.extractedText.length).toBeGreaterThan(100);
    expect(parsed.extractedSkills).toContain("Next.js");
    expect(parsed.extractedSkills).toContain("JavaScript");
    expect(parsed.extractedSkills).toContain("MySQL");
    expect(parsed.extractedSkills).toContain("Prisma");
  });

  it("reports FAILED status instead of fake success on corrupted PDFs", async () => {
    const broken = Buffer.from("%PDF-1.4 corrupted-binary-garbage");
    const parsed = await parseResumeBuffer(broken, "PDF");
    expect(["FAILED", "NO_TEXT_FOUND"]).toContain(parsed.processingStatus);
    expect(parsed.extractedSkills).toEqual([]);
  });
});
