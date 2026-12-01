"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldAlert, Trash2, CheckCircle2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Input, Select } from "@/components/ui/input.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { ConfirmDialog } from "@/components/ui/dialog.jsx";
import { useToast } from "@/components/ui/toast.jsx";
import { formatDate } from "@/lib/utils.js";

export function AdminJobsClient({ initialJobs }) {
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
      return (
        j.title.toLowerCase().includes(needle) ||
        j.company.name.toLowerCase().includes(needle)
      );
    }
    return true;
  });

  async function moderateJob(jobId, nextStatus, reason = "") {
    const res = await fetch(`/api/admin/jobs/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus, moderationReason: reason }),
    });
    const json = await res.json();
    if (!res.ok) return toast({ title: "Error", description: json.error, type: "error" });
    setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: nextStatus } : j)));
    toast({ title: "Job Moderation Updated", type: "success" });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/jobs/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not delete job.");
      setJobs((prev) => prev.filter((j) => j.id !== deleteTarget.id));
      toast({ title: "Job Removed Permanently", type: "success" });
      setDeleteTarget(null);
    } catch (err) {
      toast({ title: "Error", description: err.message, type: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search jobs by title or company..."
          className="max-w-md"
        />
        <Select className="w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="CLOSED">Closed</option>
          <option value="MODERATED_CLOSED">Moderated Closed</option>
        </Select>
      </div>

      <div className="space-y-3">
        {filtered.map((job) => (
          <Card key={job.id}>
            <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/jobs/${job.id}`} className="font-semibold hover:text-primary">
                    {job.title}
                  </Link>
                  <StatusBadge status={job.status} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {job.company.name} · Owner: {job.recruiter.user.name} ({job.recruiter.user.email}) ·{" "}
                  {job._count.applications} applicant(s) · {formatDate(job.createdAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link href={`/admin/jobs/${job.id}`}>
                  <Button size="sm" variant="outline">
                    <Eye className="h-3.5 w-3.5" /> Inspect
                  </Button>
                </Link>
                {job.status === "PUBLISHED" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      moderateJob(job.id, "MODERATED_CLOSED", "Closed by administrator review")
                    }
                  >
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-600" /> Moderate &amp; Close
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => moderateJob(job.id, "PUBLISHED")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Reopen / Publish
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(job)}>
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Remove Job Listing Permanently?"
        description={`This will permanently delete "${deleteTarget?.title}" and its associated applications.`}
        confirmLabel="Remove Job"
        loading={busy}
      />
    </div>
  );
}
