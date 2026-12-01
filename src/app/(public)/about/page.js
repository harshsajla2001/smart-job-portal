import Link from "next/link";
import { Calculator, Database, Lock, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Button } from "@/components/ui/button.jsx";

export const metadata = { title: "About SmartHire" };

export default function AboutPage() {
  return (
    <div className="container-page py-12 space-y-10 max-w-4xl">
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
          About SmartHire
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          Smart Job Portal with Resume Analysis and Candidate Matching is a full-stack recruitment
          platform built to organize candidate profiles, resume versioning, job search, and
          transparent skill comparison in one cohesive system.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Card>
          <CardContent className="p-6 space-y-2">
            <Calculator className="h-6 w-6 text-primary" />
            <h2 className="font-semibold">Rule-Based Skill Matching</h2>
            <p className="text-sm text-muted-foreground">
              Every match percentage is computed deterministically from normalized resume keywords
              and recruiter-specified required skills — never from opaque black-box ML models.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 space-y-2">
            <Lock className="h-6 w-6 text-primary" />
            <h2 className="font-semibold">Role-Based Access Control</h2>
            <p className="text-sm text-muted-foreground">
              Server-side RBAC separates Candidate, Recruiter, and Administrator permissions,
              protecting private resumes and internal recruiter evaluation notes.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 space-y-2">
            <Database className="h-6 w-6 text-primary" />
            <h2 className="font-semibold">Relational MySQL + Prisma</h2>
            <p className="text-sm text-muted-foreground">
              Normalized database tables enforce unique emails, duplicate-application prevention,
              status history trails, and reproducible match records.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 space-y-2">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <h2 className="font-semibold">Academic &amp; Production Standards</h2>
            <p className="text-sm text-muted-foreground">
              Developed as a BCA capstone project following modern Next.js App Router, Zod
              validation, OWASP authentication, and clean modular architecture.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-3">
        <Link href="/jobs"><Button>Browse Jobs</Button></Link>
        <Link href="/register"><Button variant="outline">Create Account</Button></Link>
      </div>
    </div>
  );
}
