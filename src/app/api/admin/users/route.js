import { prisma } from "@/lib/db.js";
import { handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";

export async function GET(request) {
  try {
    await requireRole("ADMIN");
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const role = searchParams.get("role") || "ALL";
    const status = searchParams.get("status") || "ALL";

    const where = {};
    if (q) {
      where.OR = [{ name: { contains: q } }, { email: { contains: q } }];
    }
    if (role !== "ALL") where.role = role;
    if (status !== "ALL") where.accountStatus = status;

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        accountStatus: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        candidateProfile: { select: { id: true, location: true, profileCompletion: true } },
        recruiterProfile: {
          select: { id: true, designation: true, company: { select: { name: true } } },
        },
      },
    });

    return ok({ users });
  } catch (err) {
    return handleApiError(err, "Failed to load users.");
  }
}
