import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";

export async function PATCH(request, { params }) {
  try {
    const admin = await requireRole("ADMIN");
    const { id } = await params;
    const { isVerified } = await request.json();

    const company = await prisma.company.findUnique({ where: { id } });
    if (!company) return fail("Company not found.", 404);

    const updated = await prisma.$transaction(async (tx) => {
      const c = await tx.company.update({
        where: { id },
        data: { isVerified: Boolean(isVerified) },
      });
      await tx.adminActionLog.create({
        data: {
          adminId: admin.id,
          action: isVerified ? "COMPANY_VERIFIED" : "COMPANY_UNVERIFIED",
          targetType: "Company",
          targetId: id,
          details: { companyName: company.name },
        },
      });
      return c;
    });

    return ok({ company: updated, message: "Company verification status updated." });
  } catch (err) {
    return handleApiError(err, "Failed to update company.");
  }
}
