import { prisma } from "@/lib/db.js";
import { handleApiError, ok } from "@/lib/api-response.js";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const industry = searchParams.get("industry")?.trim() || "";

    const where = {};
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { location: { contains: q } },
        { industry: { contains: q } },
      ];
    }
    if (industry && industry !== "ALL") {
      where.industry = industry;
    }

    const companies = await prisma.company.findMany({
      where,
      orderBy: [{ isVerified: "desc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            jobs: { where: { status: "PUBLISHED" } },
          },
        },
      },
    });

    return ok({ companies });
  } catch (err) {
    return handleApiError(err, "Failed to load companies.");
  }
}
