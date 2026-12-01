import { created, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { jobFormSchema } from "@/lib/validations/job.js";
import { createRecruiterJob, searchPublishedJobs } from "@/services/jobs/index.js";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await searchPublishedJobs({
      q: searchParams.get("q") || "",
      location: searchParams.get("location") || "",
      category: searchParams.get("category") || "",
      workMode: searchParams.get("workMode") || "",
      employmentType: searchParams.get("employmentType") || "",
      skill: searchParams.get("skill") || "",
      expMin: searchParams.get("expMin") || "",
      salaryMin: searchParams.get("salaryMin") || "",
      postedWithin: searchParams.get("postedWithin") || "",
      sort: searchParams.get("sort") || "newest",
      page: searchParams.get("page") || "1",
      limit: searchParams.get("limit") || "9",
    });

    return ok(result);
  } catch (err) {
    return handleApiError(err, "Failed to search jobs.");
  }
}

export async function POST(request) {
  try {
    const user = await requireRole("RECRUITER");
    const body = await request.json();
    const parsed = jobFormSchema.parse(body);

    const job = await createRecruiterJob({
      recruiterProfile: user.recruiterProfile,
      payload: parsed,
    });

    return created({ job, message: "Job listing created." });
  } catch (err) {
    return handleApiError(err, "Failed to create job listing.");
  }
}
