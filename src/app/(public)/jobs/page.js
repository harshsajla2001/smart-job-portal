import { searchPublishedJobs } from "@/services/jobs/index.js";
import { JobSearchClient } from "@/components/jobs/job-search-client.jsx";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Find Jobs",
};

export default async function PublicJobsPage({ searchParams }) {
  const sp = await searchParams;
  let result = {
    jobs: [],
    pagination: { page: 1, limit: 9, total: 0, totalPages: 1 },
  };

  try {
    result = await searchPublishedJobs({
      q: sp.q || "",
      location: sp.location || "",
      category: sp.category || "",
      workMode: sp.workMode || "",
      employmentType: sp.employmentType || "",
      skill: sp.skill || "",
      postedWithin: sp.postedWithin || "",
      sort: sp.sort || "newest",
      page: sp.page || "1",
      limit: "9",
    });
  } catch {
    // Graceful fallback if DB is unreachable
  }

  return (
    <div className="container-page py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Explore Open Positions</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Filter active vacancies by skills, work mode, employment type, and location.
        </p>
      </div>

      <JobSearchClient
        initialJobs={result.jobs}
        pagination={result.pagination}
        initialFilters={sp}
      />
    </div>
  );
}
