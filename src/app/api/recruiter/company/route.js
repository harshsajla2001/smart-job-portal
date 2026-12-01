import { prisma } from "@/lib/db.js";
import { handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { companyUpdateSchema } from "@/lib/validations/job.js";

export async function GET() {
  try {
    const user = await requireRole("RECRUITER");
    const recruiter = await prisma.recruiterProfile.findUnique({
      where: { id: user.recruiterProfile.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        company: true,
      },
    });

    return ok({ recruiter, company: recruiter?.company });
  } catch (err) {
    return handleApiError(err, "Failed to load company profile.");
  }
}

export async function PUT(request) {
  try {
    const user = await requireRole("RECRUITER");
    const body = await request.json();
    const parsed = companyUpdateSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const company = await tx.company.update({
        where: { id: user.recruiterProfile.companyId },
        data: {
          name: parsed.name,
          website: parsed.website || null,
          industry: parsed.industry || null,
          size: parsed.size || null,
          location: parsed.location || null,
          description: parsed.description || null,
          linkedinUrl: parsed.linkedinUrl || null,
          twitterUrl: parsed.twitterUrl || null,
          logoUrl: parsed.logoUrl || null,
        },
      });

      const recruiter = await tx.recruiterProfile.update({
        where: { id: user.recruiterProfile.id },
        data: {
          designation: parsed.recruiterDesignation || null,
          phone: parsed.recruiterPhone || null,
          bio: parsed.recruiterBio || null,
        },
      });

      return { company, recruiter };
    });

    return ok({ ...result, message: "Company profile updated successfully." });
  } catch (err) {
    return handleApiError(err, "Failed to update company profile.");
  }
}
