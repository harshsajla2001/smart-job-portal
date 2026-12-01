import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockSession, mockPrisma } = vi.hoisted(() => ({
  mockSession: { user: null },
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    application: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("@/lib/auth.js", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getSessionUser: vi.fn(async () => mockSession.user),
    setSessionCookie: vi.fn(async () => {}),
    clearSessionCookie: vi.fn(async () => {}),
  };
});

vi.mock("@/lib/db.js", () => ({
  prisma: mockPrisma,
  default: mockPrisma,
}));

import { POST as registerCandidate } from "@/app/api/auth/register/candidate/route.js";
import { GET as getAdminOverview } from "@/app/api/admin/overview/route.js";
import { GET as getApplicationDetail } from "@/app/api/applications/[id]/route.js";
import { POST as createJob } from "@/app/api/jobs/route.js";

describe("API Route Handlers Security & Behavior", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSession.user = null;
  });

  it("rejects duplicate email registration with 409", async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({ id: "u1", email: "dup@example.com" });

    const req = new Request("http://localhost/api/auth/register/candidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test User",
        email: "dup@example.com",
        password: "Password123",
        confirmPassword: "Password123",
      }),
    });

    const res = await registerCandidate(req);
    expect(res.status).toBe(409);
  });

  it("blocks unauthenticated and non-admin requests to /api/admin/overview", async () => {
    const resUnauth = await getAdminOverview();
    expect(resUnauth.status).toBe(401);

    mockSession.user = { id: "u1", role: "CANDIDATE", accountStatus: "ACTIVE" };
    const resForbidden = await getAdminOverview();
    expect(resForbidden.status).toBe(403);
  });

  it("prevents candidates from creating recruiter job listings", async () => {
    mockSession.user = {
      id: "u1",
      role: "CANDIDATE",
      accountStatus: "ACTIVE",
      candidateProfile: { id: "cand_1" },
    };

    const req = new Request("http://localhost/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Test Job" }),
    });

    const res = await createJob(req);
    expect(res.status).toBe(403);
  });

  it("strips private recruiterNotes when a candidate views their own application", async () => {
    mockSession.user = {
      id: "u1",
      role: "CANDIDATE",
      accountStatus: "ACTIVE",
      candidateProfile: { id: "cand_1" },
    };

    mockPrisma.application.findUnique.mockResolvedValueOnce({
      id: "app_1",
      candidateId: "cand_1",
      status: "SHORTLISTED",
      recruiterNotes: "TOP SECRET INTERNAL SALARY NOTE",
      job: { company: {}, skills: [] },
      resume: {},
      candidate: {},
      statusHistory: [],
    });

    const res = await getApplicationDetail(new Request("http://localhost/api/applications/app_1"), {
      params: Promise.resolve({ id: "app_1" }),
    });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.application.recruiterNotes).toBeUndefined();
  });
});
