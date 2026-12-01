"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Users } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Input, Select } from "@/components/ui/input.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { EmptyState } from "@/components/ui/empty-state.jsx";
import { APPLICATION_STATUS_LABELS, formatDate } from "@/lib/utils.js";

const PIPELINE_STAGES = [
  "APPLIED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
];

export function ApplicantsPipelineClient({ applications }) {
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState("list"); // "list" | "pipeline"

  const filtered = (applications || []).filter((app) => {
    if (statusFilter !== "ALL" && app.status !== statusFilter) return false;
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      return (
        app.candidate.user.name.toLowerCase().includes(needle) ||
        app.candidate.user.email.toLowerCase().includes(needle)
      );
    }
    return true;
  });

  const counts = PIPELINE_STAGES.reduce((acc, st) => {
    acc[st] = (applications || []).filter((a) => a.status === st).length;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Pipeline Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {PIPELINE_STAGES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(statusFilter === st ? "ALL" : st)}
            className={`rounded-xl border p-3.5 text-left transition-all ${
              statusFilter === st
                ? "border-primary bg-primary/5"
                : "border-border bg-card hover:bg-muted/40"
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {APPLICATION_STATUS_LABELS[st]}
            </p>
            <p className="mt-1 text-2xl font-bold">{counts[st] || 0}</p>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-1 gap-3 max-w-xl">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search applicants by name or email..."
          />
          <Select
            className="w-44"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            {Object.entries(APPLICATION_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </Select>
        </div>

        <div className="flex gap-1 rounded-lg border border-border bg-card p-1 self-start">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              viewMode === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            List View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("pipeline")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              viewMode === "pipeline" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            Pipeline Columns
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No applicants found"
          description="No candidate applications match your current filter."
        />
      ) : viewMode === "list" ? (
        <div className="space-y-3">
          {filtered.map((app) => (
            <Card key={app.id}>
              <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/recruiter/applications/${app.id}`}
                      className="text-base font-semibold hover:text-primary"
                    >
                      {app.candidate.user.name}
                    </Link>
                    <StatusBadge status={app.status} />
                    {app.matchScore !== null && (
                      <Badge
                        variant={
                          app.matchScore >= 75
                            ? "success"
                            : app.matchScore >= 45
                              ? "warning"
                              : "danger"
                        }
                      >
                        {app.matchScore}% skill match
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {app.candidate.headline || app.candidate.user.email} · Applied{" "}
                    {formatDate(app.appliedAt)} · Resume: {app.resume.originalFilename}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a href={`/api/resumes/${app.resume.id}/download`}>
                    <Button size="sm" variant="outline">
                      <Download className="h-3.5 w-3.5" /> Resume
                    </Button>
                  </a>
                  <Link href={`/recruiter/applications/${app.id}`}>
                    <Button size="sm">Review Candidate</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 overflow-x-auto">
          {PIPELINE_STAGES.map((stage) => {
            const stageApps = filtered.filter((a) => a.status === stage);
            return (
              <div key={stage} className="rounded-xl border border-border bg-muted/30 p-3 space-y-2.5 min-w-[200px]">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold">{APPLICATION_STATUS_LABELS[stage]}</span>
                  <Badge variant="outline">{stageApps.length}</Badge>
                </div>
                <div className="space-y-2">
                  {stageApps.map((app) => (
                    <Link
                      key={app.id}
                      href={`/recruiter/applications/${app.id}`}
                      className="block rounded-lg border border-border bg-card p-3 hover:border-primary/40 transition-colors space-y-1.5"
                    >
                      <p className="text-sm font-semibold truncate">{app.candidate.user.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {app.candidate.headline || app.candidate.user.email}
                      </p>
                      {app.matchScore !== null && (
                        <Badge variant="primary">{app.matchScore}% match</Badge>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
