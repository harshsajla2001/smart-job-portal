import Link from "next/link";
import { Briefcase } from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-primary/5 via-background to-background">
      <header className="p-6 flex items-center justify-between container-page">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-lg">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Briefcase className="h-5 w-5" />
          </span>
          <span>
            Smart<span className="text-primary">Hire</span>
          </span>
        </Link>
        <Link href="/jobs" className="text-sm font-medium text-muted-foreground hover:text-foreground">
          Browse Jobs →
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
