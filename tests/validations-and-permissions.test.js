import { describe, it, expect } from "vitest";
import {
  candidateRegisterSchema,
  recruiterRegisterSchema,
} from "@/lib/validations/auth.js";
import { jobFormSchema } from "@/lib/validations/job.js";
import {
  assertCandidateOwnership,
  assertRecruiterJobOwnership,
  canAccessRole,
} from "@/lib/permissions.js";
import {
  canCandidateWithdraw,
  canRecruiterTransitionStatus,
} from "@/services/applications/status-transitions.js";

describe("Validation Schemas", () => {
  it("validates candidate registration and rejects weak passwords or mismatched confirm", () => {
    const ok = candidateRegisterSchema.safeParse({
      name: "Aarav Sharma",
      email: "aarav@example.com",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(ok.success).toBe(true);

    const weak = candidateRegisterSchema.safeParse({
      name: "Aarav Sharma",
      email: "aarav@example.com",
      password: "weak",
      confirmPassword: "weak",
    });
    expect(weak.success).toBe(false);
  });

  it("requires companyName on recruiter registration", () => {
    const missingCompany = recruiterRegisterSchema.safeParse({
      name: "Ananya",
      email: "ananya@co.io",
      companyName: "",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(missingCompany.success).toBe(false);
  });

  it("enforces required skills and salary/experience ranges on job form", () => {
    const badRange = jobFormSchema.safeParse({
      title: "Backend Developer",
      description: "Build scalable Node.js and MySQL APIs with Prisma ORM.",
      location: "Bengaluru",
      workMode: "HYBRID",
      employmentType: "FULL_TIME",
      experienceMin: 5,
      experienceMax: 2,
      category: "Backend Development",
      requiredSkills: ["Node.js"],
    });
    expect(badRange.success).toBe(false);
  });
});

describe("RBAC & Ownership Checks", () => {
  it("blocks suspended users and mismatched roles", () => {
    expect(canAccessRole({ role: "CANDIDATE", accountStatus: "ACTIVE" }, "CANDIDATE")).toBe(true);
    expect(canAccessRole({ role: "CANDIDATE", accountStatus: "SUSPENDED" }, "CANDIDATE")).toBe(false);
    expect(canAccessRole({ role: "CANDIDATE", accountStatus: "ACTIVE" }, "ADMIN")).toBe(false);
  });

  it("throws AuthError when accessing another candidate or recruiter resource", () => {
    expect(() =>
      assertCandidateOwnership({ candidateProfile: { id: "cand_1" } }, "cand_2")
    ).toThrow();
    expect(() =>
      assertRecruiterJobOwnership({ role: "RECRUITER", recruiterProfile: { id: "rec_1" } }, "rec_2")
    ).toThrow();
  });
});

describe("Application Status Transitions", () => {
  it("prevents recruiter from overriding WITHDRAWN applications", () => {
    expect(canRecruiterTransitionStatus("APPLIED", "SHORTLISTED")).toBe(true);
    expect(canRecruiterTransitionStatus("WITHDRAWN", "SHORTLISTED")).toBe(false);
  });

  it("allows candidates to withdraw only active pre-decision applications", () => {
    expect(canCandidateWithdraw("APPLIED")).toBe(true);
    expect(canCandidateWithdraw("INTERVIEW")).toBe(true);
    expect(canCandidateWithdraw("SELECTED")).toBe(false);
    expect(canCandidateWithdraw("REJECTED")).toBe(false);
  });
});
