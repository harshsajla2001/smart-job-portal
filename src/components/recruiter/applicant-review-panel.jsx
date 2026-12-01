"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Input, Label, Select, Textarea } from "@/components/ui/input.jsx";
import { useToast } from "@/components/ui/toast.jsx";
import { APPLICATION_STATUS_LABELS } from "@/lib/utils.js";

export function ApplicantReviewPanel({ applicationId, initialStatus, initialNotes }) {
  const router = useRouter();
  const { toast } = useToast();
  const [status, setStatus] = useState(initialStatus);
  const [note, setNote] = useState("");
  const [recruiterNotes, setRecruiterNotes] = useState(initialNotes || "");
  const [saving, setSaving] = useState(false);

  const isWithdrawn = initialStatus === "WITHDRAWN";

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, note, recruiterNotes }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not update application.");
      setNote("");
      toast({ title: "Review Saved", description: "Applicant status and notes updated.", type: "success" });
      router.refresh();
    } catch (err) {
      toast({ title: "Update Error", description: err.message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pipeline Decision &amp; Private Notes</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label htmlFor="status-select">Application Status</Label>
            <Select
              id="status-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={isWithdrawn}
            >
              {Object.entries(APPLICATION_STATUS_LABELS)
                .filter(([k]) => k !== "WITHDRAWN" || initialStatus === "WITHDRAWN")
                .map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </Select>
            {isWithdrawn && (
              <p className="mt-1 text-xs text-muted-foreground">
                This application was withdrawn by the candidate.
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="timeline-note">Candidate-Visible Status Update Note (Optional)</Label>
            <Input
              id="timeline-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Shortlisted for technical interview round"
              disabled={isWithdrawn}
            />
          </div>

          <div>
            <Label htmlFor="private-notes">Internal Recruiter Notes (Private — never shown to candidate)</Label>
            <Textarea
              id="private-notes"
              rows={4}
              value={recruiterNotes}
              onChange={(e) => setRecruiterNotes(e.target.value)}
              placeholder="Record interview feedback, compensation fit, or follow-up items..."
            />
          </div>

          <Button type="submit" className="w-full" disabled={saving || isWithdrawn}>
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Update Status & Save Notes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
