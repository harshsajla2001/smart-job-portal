"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, ExternalLink, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { EmptyState } from "@/components/ui/empty-state.jsx";
import { useToast } from "@/components/ui/toast.jsx";
import { formatDate, WORK_MODE_LABELS } from "@/lib/utils.js";

export function SavedJobsClient({ initialSaved }) {
  const { toast } = useToast();
  const [items, setItems] = useState(initialSaved || []);

  async function removeSaved(jobId) {
    const res = await fetch(`/api/saved-jobs/${jobId}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.job.id !== jobId));
      toast({ title: "Removed from Saved Jobs", type: "success" });
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Bookmark}
        title="No saved jobs yet"
        description="Bookmark interesting openings while browsing jobs so you can compare matches and apply later."
        action={
          <Link href="/candidate/jobs">
            <Button>Browse Open Jobs</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {items.map((item) => (
        <Card key={item.id}>
          <CardContent className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link
                  href={`/jobs/${item.job.slug}`}
                  className="font-semibold text-foreground hover:text-primary"
                >
                  {item.job.title}
                </Link>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {item.job.company.name} · {item.job.location} · {WORK_MODE_LABELS[item.job.workMode]}
                </p>
              </div>
              <StatusBadge status={item.job.status} />
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
              <span className="text-muted-foreground">Saved {formatDate(item.savedAt)}</span>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => removeSaved(item.job.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-rose-500" /> Remove
                </Button>
                <Link href={`/jobs/${item.job.slug}`}>
                  <Button size="sm">
                    <ExternalLink className="h-3.5 w-3.5" /> View &amp; Apply
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
