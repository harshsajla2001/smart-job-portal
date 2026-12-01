import Link from "next/link";
import { Building2, CheckCircle2, MapPin } from "lucide-react";
import { prisma } from "@/lib/db.js";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Badge } from "@/components/ui/badge.jsx";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Companies",
};

export default async function CompaniesPage() {
  let companies = [];
  try {
    companies = await prisma.company.findMany({
      orderBy: [{ isVerified: "desc" }, { name: "asc" }],
      include: {
        _count: { select: { jobs: { where: { status: "PUBLISHED" } } } },
      },
    });
  } catch {
    // Graceful fallback
  }

  return (
    <div className="container-page py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Hiring Companies</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Discover employers using SmartHire to review candidates transparently.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {companies.map((c) => (
          <Link key={c.id} href={`/companies/${c.slug}`}>
            <Card className="h-full hover:border-primary/40 hover:shadow-card transition-all">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
                    {c.name.slice(0, 2).toUpperCase() || <Building2 className="h-5 w-5" />}
                  </div>
                  {c.isVerified && (
                    <Badge variant="primary">
                      <CheckCircle2 className="h-3 w-3" /> Verified
                    </Badge>
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">{c.name}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {c.industry || "Technology"} {c.size ? `· ${c.size}` : ""}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {c.description || "Employer profile on SmartHire."}
                </p>
                <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    {c.location || "India"}
                  </span>
                  <span className="font-semibold text-primary">
                    {c._count?.jobs || 0} open job(s)
                  </span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
