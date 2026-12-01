"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit, Users, Trash2, Eye, PlusCircle, Lock, Globe } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Input, Select } from "@/components/ui/input.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { ConfirmDialog } from "@/components/ui/dialog.jsx";
import { EmptyState } from "@/components/ui/empty-state.jsx";
import { useToast } from "@/components/ui/toast.jsx";
import { formatDate, WORK_MODE_LABELS } from "@/lib/utils.js";

export function RecruiterJobsClient({ initialJobs }) {
  const router = useRouter();
  const { toast } = useToast();
  const [jobs, setJobs] = useState(initialJobs || []);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const filtered = jobs.filter((j) => {
    if (statusFilter !== "ALL" && j.status !== statusFilter) return false;
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      return j.title.toLowerCase().includes(needle) || j.location.toLowerCase().includes(needle);
    }
    return true;
  });

  async function changeStatus(job, nextStatus) {
    const res = await fetch(`/api/jobs/${job.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: job.title,
        description: job.description,
        responsibilities: job.responsibilities || "",
        location: job.location,
        workMode: job.workMode,
        employmentType: job.employmentType,
        experienceMin: job.experienceMin,
        experienceMax: job.experienceMax,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        salaryCurrency: job.salaryCurrency || "INR",
        category: job.category,
        requiredSkills: job.requiredSkills,
        preferredSkills: job.preferredSkills,
        status: nextStatus,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      return toast({ title: "Error", description: json.error, type: "error" });
    }
    setJobs((prev) => prev.map((x) => (x.id === job.id ? json.data.job : x)));
    toast({ title: `Job marked ${nextStatus}`, type: "success" });
    router.refresh();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/jobs/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Cannot delete job.");
      setJobs((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      toast({ title: "Job Deleted", type: "success" });
      setDeleteTarget(null);
    } catch (err) {
      toast({ title: "Error", description: err.message, type: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-1 gap-3 max-w-xl">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search your jobs by title or location..."
          />
          <Select
            className="w-44"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="CLOSED">Closed</option>
            <option value="MODERATED_CLOSED">Moderated</option>
          </Select>
        </div>
        <Link href="/recruiter/jobs/new">
          <Button>
            <PlusCircle className="h-4 w-4" /> Post New Job
          </Button>
        </Link>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No job listings found"
          description="Create a new job listing or adjust your search filter."
          action={
            <Link href="/recruiter/jobs/new">
              <Button>Create Job Listing</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((job) => (
            <Card key={job.id}>
              <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/recruiter/jobs/${job.id}/applicants`}
                      className="text-base font-semibold hover:text-primary"
                    >
                      {job.title}
                    </Link>
                    <StatusBadge status={job.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {job.location} · {WORK_MODE_LABELS[job.workMode]} · Created{" "}
                    {formatDate(job.createdAt)} · {job.applicationsCount} applicant(s) ·{" "}
                    {job.viewsCount} views
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link href={`/recruiter/jobs/${job.id}/applicants`}>
                    <Button size="sm">
                      <Users className="h-3.5 w-3.5" /> Applicants ({job.applicationsCount})
                    </Button>
                  </Link>
                  <Link href={`/recruiter/jobs/${job.id}/edit`}>
                    <Button size="sm" variant="outline">
                      <Edit className="h-3.5 w-3.5" /> Edit
                    </Button>
                  </Link>
                  <Link href={`/jobs/${job.slug}`} target="_blank">
                    <Button size="sm" variant="ghost">
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </Button>
                  </Link>
                  {job.status === "PUBLISHED" && (
                    <Button size="sm" variant="outline" onClick={() => changeStatus(job, "CLOSED")}>
                      <Lock className="h-3.5 w-3.5" /> Close
                    </Button>
                  )}
                  {(job.status === "DRAFT" || job.status === "CLOSED") && (
                    <Button size="sm" variant="outline" onClick={() => changeStatus(job, "PUBLISHED")}>
                      <Globe className="h-3.5 w-3.5" /> Publish
                    </Button>
                  )}
                  {(job.status === "DRAFT" || job.applicationsCount === 0) && (
                    <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(job)}>
                      <Trash2 className="h-4 w-4 text-rose-500" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Job Listing?"
        description={`Delete "${deleteTarget?.title}" permanently?`}
        confirmLabel="Delete Job"
        loading={busy}
      />
    </div>
  );
}
