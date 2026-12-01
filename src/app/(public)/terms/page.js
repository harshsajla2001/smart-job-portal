export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="container-page py-12 max-w-3xl space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
      <p className="text-sm text-muted-foreground">Last updated: December 2026</p>
      <div className="space-y-4 text-sm leading-relaxed text-foreground/90">
        <p>
          By creating an account on SmartHire, you agree to provide accurate profile, company, and
          job listing information and to use the platform solely for legitimate recruitment
          activities.
        </p>
        <h2 className="text-lg font-semibold pt-2">1. Informational Match Scores</h2>
        <p>
          Resume match percentages are provided strictly as an informational keyword-comparison
          reference. They do not constitute automated hiring or rejection decisions.
        </p>
        <h2 className="text-lg font-semibold pt-2">2. Platform Moderation</h2>
        <p>
          Administrators reserve the right to close inappropriate job listings or suspend accounts
          that violate platform integrity or submit fraudulent data.
        </p>
      </div>
    </div>
  );
}
