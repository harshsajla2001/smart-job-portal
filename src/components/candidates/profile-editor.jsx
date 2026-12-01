"use client";

import { useState } from "react";
import { Plus, Save, Trash2, GraduationCap, Briefcase, FolderGit2 } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Input, Label, Select, Textarea } from "@/components/ui/input.jsx";
import { SkillBadge } from "@/components/ui/skill-badge.jsx";
import { Dialog } from "@/components/ui/dialog.jsx";
import { useToast } from "@/components/ui/toast.jsx";

export function ProfileEditor({ initialProfile }) {
  const { toast } = useToast();
  const [profile, setProfile] = useState(initialProfile);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: initialProfile.user?.name || "",
    headline: initialProfile.headline || "",
    phone: initialProfile.phone || "",
    location: initialProfile.location || "",
    summary: initialProfile.summary || "",
    linkedinUrl: initialProfile.linkedinUrl || "",
    githubUrl: initialProfile.githubUrl || "",
    portfolioUrl: initialProfile.portfolioUrl || "",
    preferredEmploymentType: initialProfile.preferredEmploymentType || "",
    preferredWorkMode: initialProfile.preferredWorkMode || "",
    preferredLocations: Array.isArray(initialProfile.preferredLocations)
      ? initialProfile.preferredLocations.join(", ")
      : "",
    desiredRole: initialProfile.desiredRole || "",
    expectedSalary: initialProfile.expectedSalary || "",
    availability: initialProfile.availability || "",
  });

  const [skills, setSkills] = useState((initialProfile.skills || []).map((s) => s.name));
  const [skillInput, setSkillInput] = useState("");

  // Modal states for Education, Experience, Projects
  const [eduOpen, setEduOpen] = useState(false);
  const [eduForm, setEduForm] = useState({
    institution: "",
    degree: "",
    fieldOfStudy: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    description: "",
  });

  const [expOpen, setExpOpen] = useState(false);
  const [expForm, setExpForm] = useState({
    company: "",
    role: "",
    employmentType: "FULL_TIME",
    startDate: "",
    endDate: "",
    isCurrent: false,
    description: "",
  });

  const [projOpen, setProjOpen] = useState(false);
  const [projForm, setProjForm] = useState({
    name: "",
    description: "",
    technologies: "",
    projectUrl: "",
    githubUrl: "",
  });

  function addSkill() {
    const entries = skillInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (entries.length === 0) return;
    const merged = [...skills];
    for (const s of entries) {
      if (!merged.some((x) => x.toLowerCase() === s.toLowerCase())) {
        merged.push(s);
      }
    }
    setSkills(merged);
    setSkillInput("");
  }

  function removeSkill(target) {
    setSkills((prev) => prev.filter((s) => s !== target));
  }

  async function saveMainProfile(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/candidate/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          preferredEmploymentType: form.preferredEmploymentType || null,
          preferredWorkMode: form.preferredWorkMode || null,
          preferredLocations: form.preferredLocations
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          skills,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save profile.");
      setProfile(json.data.profile);
      setSkills((json.data.profile.skills || []).map((s) => s.name));
      toast({ title: "Profile Saved", description: `Profile completion: ${json.data.profile.profileCompletion}%`, type: "success" });
    } catch (err) {
      toast({ title: "Save Failed", description: err.message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function addEducation(e) {
    e.preventDefault();
    const res = await fetch("/api/candidate/education", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eduForm),
    });
    const json = await res.json();
    if (!res.ok) return toast({ title: "Error", description: json.error, type: "error" });
    setProfile((p) => ({ ...p, educations: [json.data.education, ...(p.educations || [])] }));
    setEduOpen(false);
    setEduForm({ institution: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "", isCurrent: false, description: "" });
    toast({ title: "Education Added", type: "success" });
  }

  async function deleteEducation(id) {
    const res = await fetch(`/api/candidate/education/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProfile((p) => ({ ...p, educations: p.educations.filter((e) => e.id !== id) }));
      toast({ title: "Education Removed", type: "success" });
    }
  }

  async function addExperience(e) {
    e.preventDefault();
    const res = await fetch("/api/candidate/experience", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(expForm),
    });
    const json = await res.json();
    if (!res.ok) return toast({ title: "Error", description: json.error, type: "error" });
    setProfile((p) => ({ ...p, experiences: [json.data.experience, ...(p.experiences || [])] }));
    setExpOpen(false);
    setExpForm({ company: "", role: "", employmentType: "FULL_TIME", startDate: "", endDate: "", isCurrent: false, description: "" });
    toast({ title: "Experience Added", type: "success" });
  }

  async function deleteExperience(id) {
    const res = await fetch(`/api/candidate/experience/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProfile((p) => ({ ...p, experiences: p.experiences.filter((x) => x.id !== id) }));
      toast({ title: "Experience Removed", type: "success" });
    }
  }

  async function addProject(e) {
    e.preventDefault();
    const res = await fetch("/api/candidate/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...projForm,
        technologies: projForm.technologies.split(",").map((s) => s.trim()).filter(Boolean),
      }),
    });
    const json = await res.json();
    if (!res.ok) return toast({ title: "Error", description: json.error, type: "error" });
    setProfile((p) => ({ ...p, projects: [json.data.project, ...(p.projects || [])] }));
    setProjOpen(false);
    setProjForm({ name: "", description: "", technologies: "", projectUrl: "", githubUrl: "" });
    toast({ title: "Project Added", type: "success" });
  }

  async function deleteProject(id) {
    const res = await fetch(`/api/candidate/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProfile((p) => ({ ...p, projects: p.projects.filter((x) => x.id !== id) }));
      toast({ title: "Project Removed", type: "success" });
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={saveMainProfile} className="space-y-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Personal &amp; Professional Summary</CardTitle>
              <CardDescription>Profile completion: {profile.profileCompletion}%</CardDescription>
            </div>
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name" required>Full Name</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <Label htmlFor="headline">Professional Headline</Label>
              <Input
                id="headline"
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
                placeholder="e.g. Full Stack Developer | React, Next.js, MySQL"
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="location">Current Location</Label>
              <Input id="location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Bengaluru, India" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="summary">Professional Summary</Label>
              <Textarea
                id="summary"
                rows={4}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Summarize your technical background, key strengths, and career goals..."
              />
            </div>
          </CardContent>
        </Card>

        {/* Skills Card */}
        <Card>
          <CardHeader>
            <CardTitle>Skills</CardTitle>
            <CardDescription>Add technical skills (normalized automatically on save).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Type skills separated by commas (e.g. React, Next.js, MySQL)"
              />
              <Button type="button" variant="outline" onClick={addSkill}>
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {skills.length === 0 ? (
                <p className="text-xs text-muted-foreground">No skills added yet.</p>
              ) : (
                skills.map((skill) => (
                  <span key={skill} className="inline-flex items-center gap-1">
                    <SkillBadge skill={skill} type="required" />
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="text-xs text-muted-foreground hover:text-destructive"
                      aria-label={`Remove ${skill}`}
                    >
                      ×
                    </button>
                  </span>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Links & Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Portfolio Links &amp; Job Preferences</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="linkedin">LinkedIn URL</Label>
              <Input id="linkedin" value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/..." />
            </div>
            <div>
              <Label htmlFor="github">GitHub URL</Label>
              <Input id="github" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} placeholder="https://github.com/..." />
            </div>
            <div>
              <Label htmlFor="portfolio">Portfolio Website</Label>
              <Input id="portfolio" value={form.portfolioUrl} onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })} placeholder="https://..." />
            </div>
            <div>
              <Label htmlFor="desiredRole">Desired Role</Label>
              <Input id="desiredRole" value={form.desiredRole} onChange={(e) => setForm({ ...form, desiredRole: e.target.value })} placeholder="Full Stack Engineer" />
            </div>
            <div>
              <Label htmlFor="prefType">Preferred Employment Type</Label>
              <Select
                id="prefType"
                value={form.preferredEmploymentType}
                onChange={(e) => setForm({ ...form, preferredEmploymentType: e.target.value })}
              >
                <option value="">Any</option>
                <option value="FULL_TIME">Full-time</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="PART_TIME">Part-time</option>
                <option value="CONTRACT">Contract</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="prefMode">Preferred Work Mode</Label>
              <Select
                id="prefMode"
                value={form.preferredWorkMode}
                onChange={(e) => setForm({ ...form, preferredWorkMode: e.target.value })}
              >
                <option value="">Any</option>
                <option value="REMOTE">Remote</option>
                <option value="HYBRID">Hybrid</option>
                <option value="ONSITE">On-site</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="prefLocs">Preferred Locations</Label>
              <Input id="prefLocs" value={form.preferredLocations} onChange={(e) => setForm({ ...form, preferredLocations: e.target.value })} placeholder="Bengaluru, Remote, Pune" />
            </div>
            <div>
              <Label htmlFor="availability">Availability / Notice Period</Label>
              <Input id="availability" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} placeholder="Immediate / 30 days" />
            </div>
            <div className="sm:col-span-2 flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Profile Changes"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Education Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" /> Education
          </CardTitle>
          <Button size="sm" variant="outline" onClick={() => setEduOpen(true)}>
            <Plus className="h-4 w-4" /> Add Education
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {(profile.educations || []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No education entries added yet.</p>
          ) : (
            profile.educations.map((edu) => (
              <div key={edu.id} className="flex items-start justify-between gap-4 rounded-xl border border-border p-4">
                <div>
                  <p className="font-semibold text-sm">{edu.degree}{edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ""}</p>
                  <p className="text-xs text-muted-foreground">{edu.institution} · {edu.startDate} – {edu.isCurrent ? "Present" : edu.endDate || "—"}</p>
                  {edu.description && <p className="mt-1.5 text-xs text-muted-foreground">{edu.description}</p>}
                </div>
                <Button variant="ghost" size="icon" onClick={() => deleteEducation(edu.id)} aria-label="Delete education">
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Experience Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-primary" /> Work Experience
          </CardTitle>
          <Button size="sm" variant="outline" onClick={() => setExpOpen(true)}>
            <Plus className="h-4 w-4" /> Add Experience
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {(profile.experiences || []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No work experience entries added yet.</p>
          ) : (
            profile.experiences.map((exp) => (
              <div key={exp.id} className="flex items-start justify-between gap-4 rounded-xl border border-border p-4">
                <div>
                  <p className="font-semibold text-sm">{exp.role} at {exp.company}</p>
                  <p className="text-xs text-muted-foreground">{exp.startDate} – {exp.isCurrent ? "Present" : exp.endDate || "—"}</p>
                  {exp.description && <p className="mt-1.5 text-xs text-muted-foreground">{exp.description}</p>}
                </div>
                <Button variant="ghost" size="icon" onClick={() => deleteExperience(exp.id)} aria-label="Delete experience">
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Projects Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FolderGit2 className="h-5 w-5 text-primary" /> Projects
          </CardTitle>
          <Button size="sm" variant="outline" onClick={() => setProjOpen(true)}>
            <Plus className="h-4 w-4" /> Add Project
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {(profile.projects || []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No projects added yet.</p>
          ) : (
            profile.projects.map((proj) => (
              <div key={proj.id} className="flex items-start justify-between gap-4 rounded-xl border border-border p-4">
                <div className="space-y-1.5">
                  <p className="font-semibold text-sm">{proj.name}</p>
                  {proj.description && <p className="text-xs text-muted-foreground">{proj.description}</p>}
                  {Array.isArray(proj.technologies) && proj.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {proj.technologies.map((t) => (
                        <SkillBadge key={t} skill={t} />
                      ))}
                    </div>
                  )}
                </div>
                <Button variant="ghost" size="icon" onClick={() => deleteProject(proj.id)} aria-label="Delete project">
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Add Education Modal */}
      <Dialog open={eduOpen} onClose={() => setEduOpen(false)} title="Add Education">
        <form onSubmit={addEducation} className="space-y-3">
          <div><Label required>Institution</Label><Input value={eduForm.institution} onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })} required /></div>
          <div><Label required>Degree</Label><Input value={eduForm.degree} onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })} placeholder="BCA / B.Tech" required /></div>
          <div><Label>Field of Study</Label><Input value={eduForm.fieldOfStudy} onChange={(e) => setEduForm({ ...eduForm, fieldOfStudy: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label required>Start Year/Date</Label><Input value={eduForm.startDate} onChange={(e) => setEduForm({ ...eduForm, startDate: e.target.value })} placeholder="2023" required /></div>
            <div><Label>End Year/Date</Label><Input value={eduForm.endDate} onChange={(e) => setEduForm({ ...eduForm, endDate: e.target.value })} placeholder="2026" disabled={eduForm.isCurrent} /></div>
          </div>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={eduForm.isCurrent} onChange={(e) => setEduForm({ ...eduForm, isCurrent: e.target.checked })} /> Currently studying here</label>
          <div><Label>Description</Label><Textarea rows={3} value={eduForm.description} onChange={(e) => setEduForm({ ...eduForm, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setEduOpen(false)}>Cancel</Button><Button type="submit">Add</Button></div>
        </form>
      </Dialog>

      {/* Add Experience Modal */}
      <Dialog open={expOpen} onClose={() => setExpOpen(false)} title="Add Work Experience">
        <form onSubmit={addExperience} className="space-y-3">
          <div><Label required>Company</Label><Input value={expForm.company} onChange={(e) => setExpForm({ ...expForm, company: e.target.value })} required /></div>
          <div><Label required>Role</Label><Input value={expForm.role} onChange={(e) => setExpForm({ ...expForm, role: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label required>Start Date</Label><Input value={expForm.startDate} onChange={(e) => setExpForm({ ...expForm, startDate: e.target.value })} placeholder="2025-06" required /></div>
            <div><Label>End Date</Label><Input value={expForm.endDate} onChange={(e) => setExpForm({ ...expForm, endDate: e.target.value })} placeholder="2025-12" disabled={expForm.isCurrent} /></div>
          </div>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={expForm.isCurrent} onChange={(e) => setExpForm({ ...expForm, isCurrent: e.target.checked })} /> Currently working here</label>
          <div><Label>Description</Label><Textarea rows={3} value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setExpOpen(false)}>Cancel</Button><Button type="submit">Add</Button></div>
        </form>
      </Dialog>

      {/* Add Project Modal */}
      <Dialog open={projOpen} onClose={() => setProjOpen(false)} title="Add Project">
        <form onSubmit={addProject} className="space-y-3">
          <div><Label required>Project Name</Label><Input value={projForm.name} onChange={(e) => setProjForm({ ...projForm, name: e.target.value })} required /></div>
          <div><Label>Technologies (comma-separated)</Label><Input value={projForm.technologies} onChange={(e) => setProjForm({ ...projForm, technologies: e.target.value })} placeholder="Next.js, React, MySQL" /></div>
          <div><Label>GitHub URL</Label><Input value={projForm.githubUrl} onChange={(e) => setProjForm({ ...projForm, githubUrl: e.target.value })} placeholder="https://github.com/..." /></div>
          <div><Label>Live Demo URL</Label><Input value={projForm.projectUrl} onChange={(e) => setProjForm({ ...projForm, projectUrl: e.target.value })} placeholder="https://..." /></div>
          <div><Label>Description</Label><Textarea rows={3} value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setProjOpen(false)}>Cancel</Button><Button type="submit">Add</Button></div>
        </form>
      </Dialog>
    </div>
  );
}
