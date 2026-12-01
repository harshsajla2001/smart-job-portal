"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Save } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Input, Label, Textarea } from "@/components/ui/input.jsx";
import { useToast } from "@/components/ui/toast.jsx";

export function CompanyProfileForm({ company, recruiter }) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: company?.name || "",
    website: company?.website || "",
    industry: company?.industry || "",
    size: company?.size || "",
    location: company?.location || "",
    description: company?.description || "",
    linkedinUrl: company?.linkedinUrl || "",
    twitterUrl: company?.twitterUrl || "",
    logoUrl: company?.logoUrl || "",
    recruiterDesignation: recruiter?.designation || "",
    recruiterPhone: recruiter?.phone || "",
    recruiterBio: recruiter?.bio || "",
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/recruiter/company", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update company profile.");
      toast({ title: "Company Profile Saved", type: "success" });
    } catch (err) {
      toast({ title: "Error", description: err.message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Company Information</CardTitle>
            <CardDescription>Displayed on your public company profile and job postings.</CardDescription>
          </div>
          {company?.slug && (
            <Link href={`/companies/${company.slug}`} target="_blank">
              <Button variant="outline" size="sm" type="button">
                <ExternalLink className="h-4 w-4" /> Public Page
              </Button>
            </Link>
          )}
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label required>Company Name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <Label>Industry</Label>
            <Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="Software & SaaS" />
          </div>
          <div>
            <Label>Company Size</Label>
            <Input value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} placeholder="51–200 employees" />
          </div>
          <div>
            <Label>Headquarters Location</Label>
            <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Bengaluru, India" />
          </div>
          <div>
            <Label>Website URL</Label>
            <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://company.com" />
          </div>
          <div>
            <Label>LinkedIn Page</Label>
            <Input value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} placeholder="https://linkedin.com/company/..." />
          </div>
          <div className="sm:col-span-2">
            <Label>Company Description</Label>
            <Textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Tell candidates about your mission, engineering culture, and products..."
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Recruiter Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Designation / Title</Label>
            <Input value={form.recruiterDesignation} onChange={(e) => setForm({ ...form, recruiterDesignation: e.target.value })} placeholder="Technical Talent Lead" />
          </div>
          <div>
            <Label>Contact Phone</Label>
            <Input value={form.recruiterPhone} onChange={(e) => setForm({ ...form, recruiterPhone: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <Label>Short Bio</Label>
            <Textarea rows={3} value={form.recruiterBio} onChange={(e) => setForm({ ...form, recruiterBio: e.target.value })} />
          </div>
          <div className="sm:col-span-2 flex justify-end pt-2">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Company Profile"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
