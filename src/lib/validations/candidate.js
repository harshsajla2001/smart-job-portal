import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .url("Please enter a valid URL starting with http:// or https://")
  .max(300)
  .optional()
  .or(z.literal(""));

export const candidateProfileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  headline: z.string().trim().max(200).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  location: z.string().trim().max(150).optional().or(z.literal("")),
  summary: z.string().trim().max(4000).optional().or(z.literal("")),
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  portfolioUrl: optionalUrl,
  preferredEmploymentType: z
    .enum(["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "FREELANCE"])
    .nullable()
    .optional(),
  preferredWorkMode: z.enum(["ONSITE", "HYBRID", "REMOTE"]).nullable().optional(),
  preferredLocations: z.array(z.string().trim().min(1).max(100)).max(10).optional(),
  desiredRole: z.string().trim().max(150).optional().or(z.literal("")),
  expectedSalary: z.string().trim().max(80).optional().or(z.literal("")),
  availability: z.string().trim().max(80).optional().or(z.literal("")),
  skills: z.array(z.string().trim().min(1).max(100)).max(60).optional(),
});

export const educationSchema = z.object({
  institution: z.string().trim().min(2, "Institution name is required.").max(180),
  degree: z.string().trim().min(2, "Degree is required.").max(150),
  fieldOfStudy: z.string().trim().max(150).optional().or(z.literal("")),
  startDate: z.string().trim().min(4, "Start date is required.").max(20),
  endDate: z.string().trim().max(20).optional().or(z.literal("")),
  isCurrent: z.boolean().optional().default(false),
  description: z.string().trim().max(1500).optional().or(z.literal("")),
});

export const experienceSchema = z.object({
  company: z.string().trim().min(2, "Company name is required.").max(180),
  role: z.string().trim().min(2, "Role title is required.").max(150),
  employmentType: z
    .enum(["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "FREELANCE"])
    .nullable()
    .optional(),
  startDate: z.string().trim().min(4, "Start date is required.").max(20),
  endDate: z.string().trim().max(20).optional().or(z.literal("")),
  isCurrent: z.boolean().optional().default(false),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const projectSchema = z.object({
  name: z.string().trim().min(2, "Project name is required.").max(180),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  technologies: z.array(z.string().trim().min(1).max(60)).max(25).optional().default([]),
  projectUrl: optionalUrl,
  githubUrl: optionalUrl,
});
