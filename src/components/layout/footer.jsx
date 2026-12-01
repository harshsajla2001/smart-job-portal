import Link from "next/link";
import { Briefcase } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card mt-auto">
      <div className="container-page py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Briefcase className="h-4 w-4" />
              </span>
              <span>
                Smart<span className="text-primary">Hire</span>
              </span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Transparent recruitment powered by structured profiles and deterministic,
              rule-based resume skill matching.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-3">For Candidates</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/jobs" className="hover:text-foreground">Browse Jobs</Link></li>
              <li><Link href="/companies" className="hover:text-foreground">Explore Companies</Link></li>
              <li><Link href="/register/candidate" className="hover:text-foreground">Create Candidate Account</Link></li>
              <li><Link href="/candidate/resumes" className="hover:text-foreground">Resume Analyzer</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-3">For Recruiters</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/register/recruiter" className="hover:text-foreground">Recruiter Sign Up</Link></li>
              <li><Link href="/recruiter/jobs/new" className="hover:text-foreground">Post a Job</Link></li>
              <li><Link href="/recruiter/dashboard" className="hover:text-foreground">Hiring Pipeline</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/about" className="hover:text-foreground">About SmartHire</Link></li>
              <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} SmartHire — Smart Job Portal with Resume Analysis & Candidate Matching.</p>
          <p>Built with Next.js, Tailwind CSS, Prisma & MySQL.</p>
        </div>
      </div>
    </footer>
  );
}
