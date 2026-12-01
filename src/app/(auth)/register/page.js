import Link from "next/link";
import { Building2, UserCheck, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";

export const metadata = { title: "Create Account" };

export default function RegisterRolePage() {
  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-2xl">Join SmartHire</CardTitle>
        <CardDescription>Choose how you want to use the platform.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Link
          href="/register/candidate"
          className="group flex items-start gap-4 rounded-xl border border-border p-4 transition-all hover:border-primary hover:bg-primary/5"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserCheck className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-foreground group-hover:text-primary">
              I am a Candidate (Job Seeker)
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Build your profile, upload resumes, check skill match scores, and apply to jobs.
            </p>
          </div>
          <ArrowRight className="h-4 w-4 mt-1 text-muted-foreground group-hover:text-primary" />
        </Link>

        <Link
          href="/register/recruiter"
          className="group flex items-start gap-4 rounded-xl border border-border p-4 transition-all hover:border-primary hover:bg-primary/5"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-foreground group-hover:text-primary">
              I am a Recruiter (Employer)
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Create your company profile, publish vacancies, and review matched applicants.
            </p>
          </div>
          <ArrowRight className="h-4 w-4 mt-1 text-muted-foreground group-hover:text-primary" />
        </Link>

        <div className="border-t border-border pt-4 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
