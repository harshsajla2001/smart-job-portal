import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { formatJobRecord } from "@/services/jobs/index.js";

export async function GET(_request, { params }) {
  try {
    const { slug } = await params;
    const company = await prisma.company.findUnique({
      where: { slug },
      include: {
        jobs: {
          where: { status: "PUBLISHED" },
          orderBy: { publishedAt: "desc" },
          include: {
            company: { select: { id: true, name: true, slug: true, logoUrl: true } },
            skills: true,
            _count: { select: { applications: true } },
          },
        },
      },
    });

    if (!company) return fail("Company not found.", 404);

    return ok({
      company: {
        ...company,
        jobs: company.jobs.map(formatJobRecord),
      },
    });
  } catch (err) {
    return handleApiError(err, "Failed to load company details.");
  }
}
