import { getSessionUser } from "@/lib/auth.js";
import { searchPublishedJobs } from "@/services/jobs/index.js";
import { DashboardShell } from "@/components/layout/dashboard-shell.jsx";
import { JobSearchClient } from "@/components/jobs/job-search-client.jsx";

export const dynamic = "force-dynamic";

export default async function CandidateJobsPage({ searchParams }) {
  const user = await getSessionUser();
  const sp = await searchParams;
  const result = await searchPublishedJobs({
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

  return (
    <DashboardShell
      user={user}
      title="Find Jobs"
      subtitle="Search active vacancies, inspect required skills, and check your resume match."
    >
      <JobSearchClient
        initialJobs={result.jobs}
        pagination={result.pagination}
        initialFilters={sp}
        basePath="/candidate/jobs"
        cardHrefPrefix="/jobs"
      />
    </DashboardShell>
  );
}
