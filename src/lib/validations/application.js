import { z } from "zod";

export const createApplicationSchema = z.object({
  jobId: z.string().min(1, "Job ID is required."),
  resumeId: z.string().min(1, "Please select a resume to attach."),
  coverLetter: z.string().trim().max(4000).optional().or(z.literal("")),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum([
    "APPLIED",
    "UNDER_REVIEW",
    "SHORTLISTED",
    "INTERVIEW",
    "SELECTED",
    "REJECTED",
    "WITHDRAWN",
  ]),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
  recruiterNotes: z.string().trim().max(5000).optional(),
});

export const adminUserActionSchema = z.object({
  accountStatus: z.enum(["ACTIVE", "SUSPENDED"]),
  reason: z.string().trim().max(500).optional().or(z.literal("")),
});

export const adminJobModerationSchema = z.object({
  status: z.enum(["PUBLISHED", "CLOSED", "MODERATED_CLOSED"]),
  moderationReason: z.string().trim().max(1000).optional().or(z.literal("")),
});
