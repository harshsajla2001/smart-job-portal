import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { requireRole } from "@/lib/permissions.js";
import { adminUserActionSchema } from "@/lib/validations/application.js";
import { createNotification } from "@/services/notifications/index.js";

export async function GET(_request, { params }) {
  try {
    await requireRole("ADMIN");
    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        accountStatus: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        candidateProfile: {
          include: {
            skills: true,
            _count: { select: { applications: true, resumes: true } },
          },
        },
        recruiterProfile: {
          include: {
            company: true,
            _count: { select: { jobs: true } },
          },
        },
      },
    });

    if (!user) return fail("User not found.", 404);
    return ok({ user });
  } catch (err) {
    return handleApiError(err, "Failed to load user details.");
  }
}

export async function PATCH(request, { params }) {
  try {
    const admin = await requireRole("ADMIN");
    const { id } = await params;
    const body = await request.json();
    const parsed = adminUserActionSchema.parse(body);

    if (id === admin.id) {
      return fail("You cannot suspend your own administrator account.", 400);
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return fail("User not found.", 404);

    if (target.role === "ADMIN") {
      return fail("Administrator accounts cannot be suspended via this endpoint.", 403);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: { accountStatus: parsed.accountStatus },
        select: { id: true, name: true, email: true, role: true, accountStatus: true },
      });

      await tx.adminActionLog.create({
        data: {
          adminId: admin.id,
          action:
            parsed.accountStatus === "SUSPENDED" ? "USER_SUSPENDED" : "USER_REACTIVATED",
          targetType: "User",
          targetId: id,
          details: {
            email: target.email,
            previousStatus: target.accountStatus,
            newStatus: parsed.accountStatus,
            reason: parsed.reason || null,
          },
        },
      });

      await createNotification({
        userId: id,
        title:
          parsed.accountStatus === "SUSPENDED"
            ? "Account Suspended"
            : "Account Reactivated",
        message:
          parsed.accountStatus === "SUSPENDED"
            ? "Your account has been suspended by an administrator."
            : "Your account has been reactivated. You can access all features again.",
        type: "SYSTEM",
        tx,
      });

      return user;
    });

    return ok({ user: updated, message: `User status updated to ${parsed.accountStatus}.` });
  } catch (err) {
    return handleApiError(err, "Failed to update user status.");
  }
}
