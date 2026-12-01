"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Input, Label, Select, Textarea } from "@/components/ui/input.jsx";
import { SkillBadge } from "@/components/ui/skill-badge.jsx";
import { useToast } from "@/components/ui/toast.jsx";
import { JOB_CATEGORIES } from "@/lib/utils.js";

export function JobForm({ initialJob = null }) {
  const router = useRouter();
  const { toast } = useToast();
  const isEditing = Boolean(initialJob?.id);

  const [form, setForm] = useState({
    title: initialJob?.title || "",
    category: initialJob?.category || JOB_CATEGORIES[0],
    location: initialJob?.location || "",
    workMode: initialJob?.workMode || "HYBRID",
    employmentType: initialJob?.employmentType || "FULL_TIME",
    experienceMin: initialJob?.experienceMin ?? 0,
    experienceMax: initialJob?.experienceMax ?? "",
    salaryMin: initialJob?.salaryMin ?? "",
    salaryMax: initialJob?.salaryMax ?? "",
    salaryCurrency: initialJob?.salaryCurrency || "INR",
    description: initialJob?.description || "",
    responsibilities: initialJob?.responsibilities || "",
    expiresAt: initialJob?.expiresAt
      ? new Date(initialJob.expiresAt).toISOString().slice(0, 10)
      : "",
  });

  const [requiredSkills, setRequiredSkills] = useState(initialJob?.requiredSkills || []);
  const [reqInput, setReqInput] = useState("");
  const [preferredSkills, setPreferredSkills] = useState(initialJob?.preferredSkills || []);
  const [prefInput, setPrefInput] = useState("");
  const [saving, setSaving] = useState(false);

  function addSkills(inputValue, list, setter, clearInput) {
    const items = inputValue
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!items.length) return;
    const next = [...list];
    for (const s of items) {
      if (!next.some((x) => x.toLowerCase() === s.toLowerCase())) next.push(s);
    }
    setter(next);
    clearInput("");
  }

  async function submitJob(targetStatus) {
    if (requiredSkills.length === 0) {
      return toast({
        title: "Required Skills Missing",
        description: "Add at least one required skill for resume matching.",
        type: "error",
      });
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        experienceMin: Number(form.experienceMin || 0),
        experienceMax: form.experienceMax === "" ? null : Number(form.experienceMax),
        salaryMin: form.salaryMin === "" ? null : Number(form.salaryMin),
        salaryMax: form.salaryMax === "" ? null : Number(form.salaryMax),
        expiresAt: form.expiresAt || null,
        requiredSkills,
        preferredSkills,
        status: targetStatus,
      };

      const url = isEditing ? `/api/jobs/${initialJob.id}` : "/api/jobs";
      const method = isEditing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save job.");

      toast({
        title: targetStatus === "PUBLISHED" ? "Job Published!" : "Job Saved",
        type: "success",
      });
      router.push("/recruiter/jobs");
      router.refresh();
    } catch (err) {
      toast({ title: "Save Failed", description: err.message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{isEditing ? "Edit Job Listing" : "Create Job Listing"}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label required>Job Title</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Full Stack Next.js Developer"
              required
            />
          </div>

          <div>
            <Label required>Category</Label>
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {JOB_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>

          <div>
            <Label required>Location</Label>
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Bengaluru, India or Remote"
              required
            />
          </div>

          <div>
            <Label required>Work Mode</Label>
            <Select value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value })}>
              <option value="ONSITE">On-site</option>
              <option value="HYBRID">Hybrid</option>
              <option value="REMOTE">Remote</option>
            </Select>
          </div>

          <div>
            <Label required>Employment Type</Label>
            <Select value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}>
              <option value="FULL_TIME">Full-time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="PART_TIME">Part-time</option>
              <option value="CONTRACT">Contract</option>
              <option value="FREELANCE">Freelance</option>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Min Exp (Yrs)</Label>
              <Input type="number" min="0" value={form.experienceMin} onChange={(e) => setForm({ ...form, experienceMin: e.target.value })} />
            </div>
            <div>
              <Label>Max Exp (Yrs)</Label>
              <Input type="number" min="0" value={form.experienceMax} onChange={(e) => setForm({ ...form, experienceMax: e.target.value })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Min Salary (Annual)</Label>
              <Input type="number" min="0" value={form.salaryMin} onChange={(e) => setForm({ ...form, salaryMin: e.target.value })} placeholder="600000" />
            </div>
            <div>
              <Label>Max Salary (Annual)</Label>
              <Input type="number" min="0" value={form.salaryMax} onChange={(e) => setForm({ ...form, salaryMax: e.target.value })} placeholder="1200000" />
            </div>
          </div>

          <div>
            <Label>Expiry Date (Optional)</Label>
            <Input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
          </div>

          <div className="sm:col-span-2">
            <Label required>Job Description</Label>
            <Textarea
              rows={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the role, tech stack, and team impact (at least 30 characters)..."
              required
            />
          </div>

          <div className="sm:col-span-2">
            <Label>Responsibilities</Label>
            <Textarea
              rows={4}
              value={form.responsibilities}
              onChange={(e) => setForm({ ...form, responsibilities: e.target.value })}
              placeholder="- Build responsive UI components&#10;- Write REST APIs with Next.js & MySQL"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Skills for Deterministic Matching</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label required>Required Skills (Used to calculate Match %)</Label>
            <div className="flex gap-2">
              <Input
                value={reqInput}
                onChange={(e) => setReqInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkills(reqInput, requiredSkills, setRequiredSkills, setReqInput);
                  }
                }}
                placeholder="e.g. React, Next.js, JavaScript, MySQL, Git"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => addSkills(reqInput, requiredSkills, setRequiredSkills, setReqInput)}
              >
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {requiredSkills.map((s) => (
                <span key={s} className="inline-flex items-center gap-1">
                  <SkillBadge skill={s} type="required" />
                  <button
                    type="button"
                    onClick={() => setRequiredSkills((prev) => prev.filter((x) => x !== s))}
                    className="text-xs text-muted-foreground hover:text-destructive"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Preferred Skills (Bonus — shown separately)</Label>
            <div className="flex gap-2">
              <Input
                value={prefInput}
                onChange={(e) => setPrefInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkills(prefInput, preferredSkills, setPreferredSkills, setPrefInput);
                  }
                }}
                placeholder="e.g. Docker, Prisma, Jest"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => addSkills(prefInput, preferredSkills, setPreferredSkills, setPrefInput)}
              >
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {preferredSkills.map((s) => (
                <span key={s} className="inline-flex items-center gap-1">
                  <SkillBadge skill={s} />
                  <button
                    type="button"
                    onClick={() => setPreferredSkills((prev) => prev.filter((x) => x !== s))}
                    className="text-xs text-muted-foreground hover:text-destructive"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
            <Button variant="outline" disabled={saving} onClick={() => submitJob("DRAFT")}>
              <Save className="h-4 w-4" /> Save as Draft
            </Button>
            {isEditing && initialJob.status === "PUBLISHED" && (
              <Button variant="secondary" disabled={saving} onClick={() => submitJob("CLOSED")}>
                Close Listing
              </Button>
            )}
            <Button disabled={saving} onClick={() => submitJob("PUBLISHED")}>
              <Send className="h-4 w-4" />
              {saving ? "Saving..." : "Publish Job"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
