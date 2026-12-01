"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Input, Select } from "@/components/ui/input.jsx";
import { JobCard } from "./job-card.jsx";
import { Pagination } from "@/components/ui/pagination.jsx";
import { EmptyState } from "@/components/ui/empty-state.jsx";
import { JOB_CATEGORIES } from "@/lib/utils.js";

export function JobSearchClient({
  initialJobs,
  pagination,
  initialFilters,
  basePath = "/jobs",
  cardHrefPrefix = "/jobs",
}) {
  const router = useRouter();
  const [filters, setFilters] = useState({
    q: initialFilters.q || "",
    location: initialFilters.location || "",
    category: initialFilters.category || "ALL",
    workMode: initialFilters.workMode || "ALL",
    employmentType: initialFilters.employmentType || "ALL",
    skill: initialFilters.skill || "",
    postedWithin: initialFilters.postedWithin || "",
    sort: initialFilters.sort || "newest",
  });

  function buildUrl(nextFilters, page = 1) {
    const params = new URLSearchParams();
    if (nextFilters.q.trim()) params.set("q", nextFilters.q.trim());
    if (nextFilters.location.trim()) params.set("location", nextFilters.location.trim());
    if (nextFilters.category && nextFilters.category !== "ALL")
      params.set("category", nextFilters.category);
    if (nextFilters.workMode && nextFilters.workMode !== "ALL")
      params.set("workMode", nextFilters.workMode);
    if (nextFilters.employmentType && nextFilters.employmentType !== "ALL")
      params.set("employmentType", nextFilters.employmentType);
    if (nextFilters.skill.trim()) params.set("skill", nextFilters.skill.trim());
    if (nextFilters.postedWithin) params.set("postedWithin", nextFilters.postedWithin);
    if (nextFilters.sort && nextFilters.sort !== "newest") params.set("sort", nextFilters.sort);
    if (page > 1) params.set("page", String(page));

    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  function applyFilters(e) {
    e?.preventDefault();
    router.push(buildUrl(filters, 1));
  }

  function clearFilters() {
    const reset = {
      q: "",
      location: "",
      category: "ALL",
      workMode: "ALL",
      employmentType: "ALL",
      skill: "",
      postedWithin: "",
      sort: "newest",
    };
    setFilters(reset);
    router.push(basePath);
  }

  return (
    <div className="space-y-6">
      {/* Search & Filter Panel */}
      <form
        onSubmit={applyFilters}
        className="rounded-2xl border border-border bg-card p-5 shadow-soft space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              placeholder="Search title, company, or keywords..."
              className="pl-9"
            />
          </div>
          <Input
            value={filters.location}
            onChange={(e) => setFilters({ ...filters, location: e.target.value })}
            placeholder="Location (e.g. Bengaluru, Remote)"
          />
          <Input
            value={filters.skill}
            onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
            placeholder="Skill (e.g. React, MySQL)"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          >
            <option value="ALL">All Categories</option>
            {JOB_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>

          <Select
            value={filters.workMode}
            onChange={(e) => setFilters({ ...filters, workMode: e.target.value })}
          >
            <option value="ALL">Any Work Mode</option>
            <option value="REMOTE">Remote</option>
            <option value="HYBRID">Hybrid</option>
            <option value="ONSITE">On-site</option>
          </Select>

          <Select
            value={filters.employmentType}
            onChange={(e) => setFilters({ ...filters, employmentType: e.target.value })}
          >
            <option value="ALL">Any Job Type</option>
            <option value="FULL_TIME">Full-time</option>
            <option value="INTERNSHIP">Internship</option>
            <option value="PART_TIME">Part-time</option>
            <option value="CONTRACT">Contract</option>
            <option value="FREELANCE">Freelance</option>
          </Select>

          <Select
            value={filters.postedWithin}
            onChange={(e) => setFilters({ ...filters, postedWithin: e.target.value })}
          >
            <option value="">Any Date Posted</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </Select>

          <Select
            value={filters.sort}
            onChange={(e) => {
              const next = { ...filters, sort: e.target.value };
              setFilters(next);
              router.push(buildUrl(next, 1));
            }}
          >
            <option value="newest">Sort: Newest First</option>
            <option value="salary_desc">Sort: Highest Salary</option>
            <option value="exp_asc">Sort: Entry Level First</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-muted-foreground">
            Showing <strong className="text-foreground">{initialJobs.length}</strong> of{" "}
            <strong className="text-foreground">{pagination.total}</strong> matching job(s)
          </p>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
              <X className="h-4 w-4" /> Clear Filters
            </Button>
            <Button type="submit" size="sm">
              <SlidersHorizontal className="h-4 w-4" /> Apply Filters
            </Button>
          </div>
        </div>
      </form>

      {/* Results Grid */}
      {initialJobs.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {initialJobs.map((job) => (
              <JobCard key={job.id} job={job} hrefPrefix={cardHrefPrefix} />
            ))}
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            buildHref={(p) => buildUrl(filters, p)}
          />
        </>
      ) : (
        <EmptyState
          icon={Search}
          title="No matching jobs found"
          description="Try broadening your search keywords, clearing location filters, or browsing all categories."
          action={
            <Button variant="outline" onClick={clearFilters}>
              Reset Search Filters
            </Button>
          }
        />
      )}
    </div>
  );
}
