"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, CheckCircle2, Send, Share2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Dialog } from "@/components/ui/dialog.jsx";
import { Label, Select, Textarea } from "@/components/ui/input.jsx";
import { useToast } from "@/components/ui/toast.jsx";
import { MatchScoreCard } from "@/components/resumes/match-score-card.jsx";

export function JobDetailActions({
  job,
  user,
  resumes = [],
  initialSaved = false,
  existingApplicationId = null,
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [saved, setSaved] = useState(initialSaved);
  const [saving, setSaving] = useState(false);

  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState(
    resumes.find((r) => r.isPrimary)?.id || resumes[0]?.id || ""
  );
  const [coverLetter, setCoverLetter] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [appliedId, setAppliedId] = useState(existingApplicationId);

  const [matchResult, setMatchResult] = useState(null);
  const [matchingLoading, setMatchingLoading] = useState(false);

  const isCandidate = user?.role === "CANDIDATE";

  async function toggleSave() {
    if (!user) {
      router.push(`/login?next=/jobs/${job.slug}`);
      return;
    }
    if (!isCandidate) {
      toast({ title: "Candidate Account Required", description: "Only candidates can save jobs.", type: "error" });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/saved-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not update saved job");
      setSaved(json.data.saved);
      toast({ title: json.data.saved ? "Job Saved" : "Removed from Saved", type: "success" });
    } catch (err) {
      toast({ title: "Error", description: err.message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function checkMatch(resumeIdOverride) {
    if (!user) {
      router.push(`/login?next=/jobs/${job.slug}`);
      return;
    }
    const targetResumeId = resumeIdOverride || selectedResumeId;
    if (!targetResumeId) {
      toast({
        title: "Upload a Resume First",
        description: "Please upload a PDF or DOCX resume to calculate your skill match.",
        type: "error",
      });
      router.push("/candidate/resumes");
      return;
    }

    setMatchingLoading(true);
    try {
      const res = await fetch("/api/matching", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeId: targetResumeId, jobId: job.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not calculate match.");
      setMatchResult(json.data.match);
    } catch (err) {
      toast({ title: "Match Error", description: err.message, type: "error" });
    } finally {
      setMatchingLoading(false);
    }
  }

  async function submitApplication(e) {
    e.preventDefault();
    if (!selectedResumeId) {
      toast({ title: "Select a resume", description: "Please choose a resume first.", type: "error" });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          resumeId: selectedResumeId,
          coverLetter,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Application failed.");
      setAppliedId(json.data.application.id);
      setApplyOpen(false);
      toast({
        title: "Application Submitted",
        description: `Applied to ${job.title} successfully.`,
        type: "success",
      });
      router.refresh();
    } catch (err) {
      toast({ title: "Application Error", description: err.message, type: "error" });
    } finally {
      setSubmitting(false);
    }
  }

  function handleShare() {
    navigator.clipboard?.writeText(window.location.href);
    toast({ title: "Link Copied", description: "Job link copied to clipboard.", type: "success" });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2.5">
        {appliedId ? (
          <Link href={`/candidate/applications/${appliedId}`}>
            <Button variant="success">
              <CheckCircle2 className="h-4 w-4" />
              Applied · Track Status
            </Button>
          </Link>
        ) : (
          <Button
            onClick={() => {
              if (!user) return router.push(`/login?next=/jobs/${job.slug}`);
              if (!isCandidate) {
                return toast({
                  title: "Candidate Account Required",
                  description: "Log in with a candidate account to apply.",
                  type: "error",
                });
              }
              setApplyOpen(true);
            }}
            disabled={job.status !== "PUBLISHED"}
          >
            <Send className="h-4 w-4" />
            {job.status === "PUBLISHED" ? "Apply Now" : "Applications Closed"}
          </Button>
        )}

        {(!user || isCandidate) && (
          <>
            <Button variant="outline" onClick={toggleSave} disabled={saving}>
              <Bookmark className={`h-4 w-4 ${saved ? "fill-primary text-primary" : ""}`} />
              {saved ? "Saved" : "Save Job"}
            </Button>

            <Button variant="outline" onClick={() => checkMatch()} disabled={matchingLoading}>
              <Sparkles className="h-4 w-4 text-primary" />
              {matchingLoading ? "Calculating..." : "Check Resume Match"}
            </Button>
          </>
        )}

        <Button variant="ghost" onClick={handleShare}>
          <Share2 className="h-4 w-4" />
          Share
        </Button>
      </div>

      {isCandidate && resumes.length > 1 && matchResult && (
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-muted-foreground">Compare using resume:</span>
          <Select
            className="max-w-xs h-9"
            value={selectedResumeId}
            onChange={(e) => {
              setSelectedResumeId(e.target.value);
              checkMatch(e.target.value);
            }}
          >
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} (v{r.version})
              </option>
            ))}
          </Select>
        </div>
      )}

      {matchResult && <MatchScoreCard match={matchResult} />}

      <Dialog
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply for ${job.title}`}
        description={`at ${job.company?.name}`}
      >
        {resumes.length === 0 ? (
          <div className="space-y-4 text-sm">
            <p className="text-muted-foreground">
              You haven&apos;t uploaded a resume yet. Upload a PDF or DOCX resume before submitting
              your application.
            </p>
            <Link href="/candidate/resumes">
              <Button className="w-full">Upload Resume Now</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={submitApplication} className="space-y-4">
            <div>
              <Label htmlFor="resume-select" required>
                Select Resume Version
              </Label>
              <Select
                id="resume-select"
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                required
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.originalFilename} · v{r.version})
                    {r.isPrimary ? " ★ Primary" : ""}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="cover-letter">Cover Letter (Optional)</Label>
              <Textarea
                id="cover-letter"
                rows={5}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Briefly explain why your experience and skills fit this role..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setApplyOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Submitting..." : "Confirm & Submit Application"}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
