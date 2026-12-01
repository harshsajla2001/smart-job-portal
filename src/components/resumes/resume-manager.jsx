"use client";

import { useState } from "react";
import {
  Download,
  FileText,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  Eye,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Input, Label } from "@/components/ui/input.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { SkillBadge } from "@/components/ui/skill-badge.jsx";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog.jsx";
import { EmptyState } from "@/components/ui/empty-state.jsx";
import { useToast } from "@/components/ui/toast.jsx";
import { formatDate, formatFileSize } from "@/lib/utils.js";

export function ResumeManager({ initialResumes }) {
  const { toast } = useToast();
  const [resumes, setResumes] = useState(initialResumes || []);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [isPrimary, setIsPrimary] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [previewResume, setPreviewResume] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) {
      return toast({ title: "No File Selected", description: "Choose a PDF or DOCX resume.", type: "error" });
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (title.trim()) fd.append("title", title.trim());
      fd.append("isPrimary", String(isPrimary));

      const res = await fetch("/api/resumes", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed.");

      const refresh = await fetch("/api/resumes");
      const refreshJson = await refresh.json();
      if (refresh.ok) setResumes(refreshJson.data.resumes);

      setTitle("");
      setFile(null);
      setIsPrimary(false);
      toast({ title: "Resume Uploaded", description: json.data.message, type: "success" });
    } catch (err) {
      toast({ title: "Upload Failed", description: err.message, type: "error" });
    } finally {
      setUploading(false);
    }
  }

  async function handleSetPrimary(id) {
    const res = await fetch(`/api/resumes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPrimary: true }),
    });
    if (res.ok) {
      setResumes((prev) => prev.map((r) => ({ ...r, isPrimary: r.id === id })));
      toast({ title: "Primary Resume Updated", type: "success" });
    }
  }

  async function handleReplaceFile(id, newFile) {
    if (!newFile) return;
    const fd = new FormData();
    fd.append("file", newFile);
    const res = await fetch(`/api/resumes/${id}`, { method: "PATCH", body: fd });
    const json = await res.json();
    if (!res.ok) {
      return toast({ title: "Replace Failed", description: json.error, type: "error" });
    }
    const refresh = await fetch("/api/resumes");
    const refreshJson = await refresh.json();
    if (refresh.ok) setResumes(refreshJson.data.resumes);
    toast({ title: "Resume Replaced", description: "Re-extracted skills from new version.", type: "success" });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/resumes/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not delete resume.");
      const refresh = await fetch("/api/resumes");
      const refreshJson = await refresh.json();
      if (refresh.ok) setResumes(refreshJson.data.resumes);
      toast({ title: "Resume Deleted", type: "success" });
      setDeleteTarget(null);
    } catch (err) {
      toast({ title: "Cannot Delete", description: err.message, type: "error" });
    } finally {
      setDeleting(false);
    }
  }

  async function openPreview(id) {
    const res = await fetch(`/api/resumes/${id}`);
    const json = await res.json();
    if (res.ok) setPreviewResume(json.data.resume);
  }

  return (
    <div className="space-y-6">
      {/* Upload Form */}
      <Card>
        <CardHeader>
          <CardTitle>Upload Resume Version</CardTitle>
          <CardDescription>
            Supported formats: PDF and DOCX (max 5 MB). Text and skills are extracted automatically
            using deterministic keyword matching.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <Label htmlFor="resume-title">Resume Title / Version Label</Label>
              <Input
                id="resume-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Full Stack Resume 2026"
              />
            </div>

            <div>
              <Label htmlFor="resume-file" required>PDF or DOCX File</Label>
              <Input
                id="resume-file"
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(e) => setIsPrimary(e.target.checked)}
                />
                Set as Primary
              </label>
              <Button type="submit" disabled={uploading}>
                <Upload className="h-4 w-4" />
                {uploading ? "Analyzing..." : "Upload & Analyze"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Resumes List */}
      {resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No resumes uploaded yet"
          description="Upload a text-based PDF or DOCX resume to extract skills and calculate job match percentages."
        />
      ) : (
        <div className="space-y-4">
          {resumes.map((r) => {
            const skills = Array.isArray(r.extractedSkills) ? r.extractedSkills : [];
            return (
              <Card key={r.id} className={r.isPrimary ? "border-primary/40" : ""}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-foreground">{r.title}</h3>
                          <Badge variant="outline">v{r.version}</Badge>
                          {r.isPrimary && (
                            <Badge variant="primary">
                              <Star className="h-3 w-3 fill-primary" /> Primary
                            </Badge>
                          )}
                          <StatusBadge status={r.processingStatus} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {r.originalFilename} · {r.fileType} · {formatFileSize(r.fileSize)} · Uploaded{" "}
                          {formatDate(r.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!r.isPrimary && (
                        <Button size="sm" variant="outline" onClick={() => handleSetPrimary(r.id)}>
                          <Star className="h-3.5 w-3.5" /> Set Primary
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => openPreview(r.id)}>
                        <Eye className="h-3.5 w-3.5" /> Inspect Text
                      </Button>
                      <a href={`/api/resumes/${r.id}/download`}>
                        <Button size="sm" variant="outline">
                          <Download className="h-3.5 w-3.5" /> Download
                        </Button>
                      </a>
                      <label className="inline-flex cursor-pointer">
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.docx"
                          onChange={(e) => handleReplaceFile(r.id, e.target.files?.[0])}
                        />
                        <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium hover:bg-muted">
                          <RefreshCw className="h-3.5 w-3.5" /> Replace
                        </span>
                      </label>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(r)}
                        aria-label="Delete resume"
                      >
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </div>

                  {r.processingError && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{r.processingError}</span>
                    </div>
                  )}

                  <div className="border-t border-border pt-3">
                    <p className="text-xs font-medium text-muted-foreground mb-2">
                      Extracted Normalized Skills ({skills.length})
                    </p>
                    {skills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {skills.map((s) => (
                          <SkillBadge key={s} skill={s} type="required" />
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No recognized skills from the skill dictionary were found in this document.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Text Preview Modal */}
      <Dialog
        open={Boolean(previewResume)}
        onClose={() => setPreviewResume(null)}
        title={previewResume?.title || "Extracted Resume Text"}
        description={previewResume?.originalFilename}
        maxWidth="max-w-2xl"
      >
        <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl border border-border bg-muted/50 p-4 font-mono text-xs text-foreground">
          {previewResume?.extractedText || "No text extracted from this document."}
        </pre>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Resume?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Resume"
        loading={deleting}
      />
    </div>
  );
}
