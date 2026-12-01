export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="container-page py-12 max-w-3xl space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground">Last updated: December 2026</p>
      <div className="space-y-4 text-sm leading-relaxed text-foreground/90">
        <p>
          SmartHire collects only the account, profile, company, job, and resume information
          required to operate the recruitment workflow between job seekers and employers.
        </p>
        <h2 className="text-lg font-semibold pt-2">1. Resume Confidentiality</h2>
        <p>
          Uploaded resumes (PDF and DOCX) are stored privately outside the public web root and are
          never exposed via unauthenticated URLs. Only the owning candidate, recruiters evaluating an
          application submitted to their own job listing, and authorized administrators may download
          a resume file.
        </p>
        <h2 className="text-lg font-semibold pt-2">2. Fair Skill Comparison</h2>
        <p>
          Resume matching uses strictly deterministic skill keyword comparison. Personal attributes
          such as name, age, gender, nationality, or religion are never used in match scoring.
        </p>
        <h2 className="text-lg font-semibold pt-2">3. Security Controls</h2>
        <p>
          Passwords are hashed using bcrypt, sessions use HTTP-only signed cookies, and every API
          route enforces server-side authentication and ownership checks.
        </p>
      </div>
    </div>
  );
}
