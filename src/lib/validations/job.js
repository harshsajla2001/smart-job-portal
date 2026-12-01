import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .url("Please enter a valid URL starting with http:// or https://")
  .max(300)
  .optional()
  .or(z.literal(""));

export const companyUpdateSchema = z.object({
  name: z.string().trim().min(2, "Company name must be at least 2 characters.").max(180),
  website: optionalUrl,
  industry: z.string().trim().max(120).optional().or(z.literal("")),
  size: z.string().trim().max(60).optional().or(z.literal("")),
  location: z.string().trim().max(150).optional().or(z.literal("")),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  linkedinUrl: optionalUrl,
  twitterUrl: optionalUrl,
  logoUrl: optionalUrl,
  recruiterDesignation: z.string().trim().max(120).optional().or(z.literal("")),
  recruiterPhone: z.string().trim().max(30).optional().or(z.literal("")),
  recruiterBio: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const jobFormSchema = z
  .object({
    title: z.string().trim().min(3, "Job title must be at least 3 characters.").max(200),
    description: z.string().trim().min(30, "Description must be at least 30 characters.").max(10000),
    responsibilities: z.string().trim().max(6000).optional().or(z.literal("")),
    location: z.string().trim().min(2, "Location is required.").max(150),
    workMode: z.enum(["ONSITE", "HYBRID", "REMOTE"]),
    employmentType: z.enum(["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "FREELANCE"]),
    experienceMin: z.coerce.number().int().min(0).max(40).default(0),
    experienceMax: z.coerce.number().int().min(0).max(50).nullable().optional(),
    salaryMin: z.coerce.number().int().min(0).nullable().optional(),
    salaryMax: z.coerce.number().int().min(0).nullable().optional(),
    salaryCurrency: z.string().trim().max(10).default("INR"),
    category: z.string().trim().min(2, "Category is required.").max(100),
    requiredSkills: z
      .array(z.string().trim().min(1).max(100))
      .min(1, "Please specify at least one required skill.")
      .max(30),
    preferredSkills: z.array(z.string().trim().min(1).max(100)).max(30).optional().default([]),
    status: z.enum(["DRAFT", "PUBLISHED", "CLOSED"]).default("DRAFT"),
    expiresAt: z.string().optional().nullable(),
  })
  .refine(
    (data) =>
      data.experienceMax == null || data.experienceMax >= data.experienceMin,
    {
      message: "Maximum experience must be greater than or equal to minimum experience.",
      path: ["experienceMax"],
    }
  )
  .refine(
    (data) =>
      data.salaryMin == null || data.salaryMax == null || data.salaryMax >= data.salaryMin,
    {
      message: "Maximum salary must be greater than or equal to minimum salary.",
      path: ["salaryMax"],
    }
  );
