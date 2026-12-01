import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calculator,
  CheckCircle2,
  Code2,
  Database,
  FileSearch,
  Layers,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { prisma } from "@/lib/db.js";
import { formatJobRecord } from "@/services/jobs/index.js";
import { HeroSearchBar } from "@/components/jobs/hero-search-bar.jsx";
import { JobCard } from "@/components/jobs/job-card.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Badge } from "@/components/ui/badge.jsx";

export const dynamic = "force-dynamic";

const POPULAR_CATEGORIES = [
  { name: "Full Stack Development", icon: Layers },
  { name: "Frontend Development", icon: Code2 },
  { name: "Backend Development", icon: Database },
  { name: "DevOps & Cloud", icon: Sparkles },
  { name: "Quality Assurance", icon: CheckCircle2 },
  { name: "Cybersecurity", icon: ShieldCheck },
];

export default async function HomePage() {
  let featuredJobs = [];
  let topCompanies = [];
  let stats = { jobs: 0, companies: 0, candidates: 0 };

  try {
    const [jobsRaw, companiesRaw, jobsCount, companiesCount, candidatesCount] = await Promise.all([
      prisma.job.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { publishedAt: "desc" },
        take: 6,
        include: {
          company: { select: { id: true, name: true, slug: true, logoUrl: true, isVerified: true } },
          skills: true,
          _count: { select: { applications: true } },
        },
      }),
      prisma.company.findMany({
        orderBy: [{ isVerified: "desc" }, { name: "asc" }],
        take: 4,
        include: {
          _count: { select: { jobs: { where: { status: "PUBLISHED" } } } },
        },
      }),
      prisma.job.count({ where: { status: "PUBLISHED" } }),
      prisma.company.count(),
      prisma.candidateProfile.count(),
    ]);

    featuredJobs = jobsRaw.map(formatJobRecord);
    topCompanies = companiesRaw;
    stats = { jobs: jobsCount, companies: companiesCount, candidates: candidatesCount };
  } catch {
    // Graceful fallback if DB is not yet migrated during initial setup
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-primary/5 via-background to-background py-16 sm:py-24">
        <div className="container-page text-center">
          <Badge variant="primary" className="mb-4 px-3 py-1">
            Deterministic Skill Matching · Zero Black-Box AI
          </Badge>
          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Find the Right Career with{" "}
            <span className="text-primary">Transparent Resume Matching</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
            SmartHire connects job seekers and recruiters on one unified platform. Upload your
            PDF or DOCX resume, compare normalized skills against live job requirements, and track
            every application milestone in real time.
          </p>

          <HeroSearchBar />

          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
            <span>
              <strong className="text-foreground">{stats.jobs}</strong> Active Vacancies
            </span>
            <span>·</span>
            <span>
              <strong className="text-foreground">{stats.companies}</strong> Verified Companies
            </span>
            <span>·</span>
            <span>
              <strong className="text-foreground">{stats.candidates}</strong> Registered Candidates
            </span>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="container-page py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Popular Job Categories</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Explore active openings across core engineering and product roles.
            </p>
          </div>
          <Link href="/jobs" className="text-sm font-semibold text-primary hover:underline">
            All Categories →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {POPULAR_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                href={`/jobs?category=${encodeURIComponent(cat.name)}`}
                className="group flex items-center justify-between rounded-xl border border-border bg-card p-5 shadow-soft transition-all hover:border-primary/40 hover:shadow-card"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                      {cat.name}
                    </p>
                    <p className="text-xs text-muted-foreground">View open positions</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-0.5 group-hover:text-primary transition-all" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Jobs */}
      <section className="border-y border-border bg-card/50 py-14">
        <div className="container-page">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Featured Job Openings</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Live positions published by verified recruiters.
              </p>
            </div>
            <Link href="/jobs">
              <Button variant="outline" size="sm">
                Browse All Jobs <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          {featuredJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredJobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                No published jobs found yet. Sign in as a recruiter or run database seeding to populate sample roles.
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      {/* Deterministic Resume Matching Explanation */}
      <section className="container-page py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <Badge variant="primary">Explainable Skill Analysis</Badge>
            <h2 className="text-3xl font-bold tracking-tight">
              How Rule-Based Resume Matching Works
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              Unlike opaque AI filters, SmartHire uses a deterministic, transparent skill-matching
              pipeline. Every candidate and recruiter can see the exact calculation behind every score.
            </p>
            <div className="rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-sm text-foreground">
              Match % = (Matched Required Skills ÷ Total Required Skills) × 100
            </div>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong className="text-foreground">Alias Normalization:</strong> Recognizes ReactJS → React, JS → JavaScript, NodeJS → Node.js, RESTful API → REST API.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong className="text-foreground">Fair &amp; Unbiased:</strong> Scores depend strictly on technical skills — never on name, age, gender, or personal details.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong className="text-foreground">Advisory Reference:</strong> Highlights matched and missing skills without auto-rejecting candidates.
                </span>
              </li>
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-5 space-y-2">
                <FileSearch className="h-6 w-6 text-primary" />
                <h3 className="font-semibold">1. Upload PDF or DOCX</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Secure server-side extraction reads text cleanly from PDF and Word resumes.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5 space-y-2">
                <Calculator className="h-6 w-6 text-primary" />
                <h3 className="font-semibold">2. Instant Match Score</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Compare extracted skills against recruiter-defined required skills in one click.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5 space-y-2">
                <UserCheck className="h-6 w-6 text-primary" />
                <h3 className="font-semibold">3. Candidate Benefits</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Spot missing skills before applying, manage resume versions, and track statuses.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5 space-y-2">
                <Briefcase className="h-6 w-6 text-primary" />
                <h3 className="font-semibold">4. Recruiter Pipeline</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Review applicants with side-by-side match breakdowns, notes, and status timelines.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Top Companies */}
      {topCompanies.length > 0 && (
        <section className="border-t border-border bg-card/40 py-14">
          <div className="container-page">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Top Hiring Companies</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Explore organizations actively recruiting on SmartHire.
                </p>
              </div>
              <Link href="/companies" className="text-sm font-semibold text-primary hover:underline">
                View All Companies →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {topCompanies.map((company) => (
                <Link key={company.id} href={`/companies/${company.slug}`}>
                  <Card className="h-full hover:border-primary/40 hover:shadow-card transition-all">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
                          {company.name.slice(0, 2).toUpperCase()}
                        </div>
                        {company.isVerified && <Badge variant="primary">Verified</Badge>}
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">{company.name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {company.industry || "Technology"} · {company.location || "India"}
                        </p>
                      </div>
                      <p className="text-xs font-medium text-primary">
                        {company._count?.jobs || 0} open role(s)
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Banner */}
      <section className="container-page py-16">
        <div className="rounded-2xl bg-primary px-6 py-12 text-center text-primary-foreground sm:px-12">
          <Building2 className="mx-auto mb-3 h-8 w-8 opacity-90" />
          <h2 className="text-2xl sm:text-3xl font-bold">Ready to Take the Next Step?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm sm:text-base text-primary-foreground/85">
            Create a free candidate profile to benchmark your resume, or register as a recruiter to
            publish openings and organize your hiring pipeline.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register/candidate">
              <Button variant="secondary" size="lg">
                Join as Candidate
              </Button>
            </Link>
            <Link href="/register/recruiter">
              <Button
                variant="outline"
                size="lg"
                className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
              >
                Hire as Recruiter
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
