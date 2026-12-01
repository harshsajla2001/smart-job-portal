import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Navbar } from "@/components/layout/navbar.jsx";
import { Footer } from "@/components/layout/footer.jsx";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FileQuestion className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">404 — Page Not Found</h1>
          <p className="text-sm text-muted-foreground">
            The page or listing you are looking for does not exist or may have been moved.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link href="/">
              <Button variant="outline">Back to Home</Button>
            </Link>
            <Link href="/jobs">
              <Button>Browse Jobs</Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
