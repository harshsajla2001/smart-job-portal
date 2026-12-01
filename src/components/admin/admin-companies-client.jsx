"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { useToast } from "@/components/ui/toast.jsx";

export function AdminCompaniesClient({ initialCompanies }) {
  const { toast } = useToast();
  const [companies, setCompanies] = useState(initialCompanies || []);

  async function toggleVerify(c) {
    const next = !c.isVerified;
    const res = await fetch(`/api/admin/companies/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVerified: next }),
    });
    if (res.ok) {
      setCompanies((prev) => prev.map((x) => (x.id === c.id ? { ...x, isVerified: next } : x)));
      toast({ title: next ? "Company Verified" : "Verification Removed", type: "success" });
    }
  }

  return (
    <div className="space-y-3">
      {companies.map((c) => (
        <Card key={c.id}>
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Link href={`/companies/${c.slug}`} className="font-semibold hover:text-primary">
                  {c.name}
                </Link>
                {c.isVerified ? (
                  <Badge variant="success">Verified</Badge>
                ) : (
                  <Badge variant="default">Unverified</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {c.industry || "Technology"} · {c.location || "—"} · {c._count.jobs} jobs ·{" "}
                {c._count.recruiters} recruiter(s)
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => toggleVerify(c)}>
              {c.isVerified ? (
                <><XCircle className="h-4 w-4 text-amber-600" /> Unverify</>
              ) : (
                <><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Verify Company</>
              )}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
