import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { hashPassword, verifyPassword } from "@/lib/auth.js";
import { requireAuth } from "@/lib/permissions.js";
import { changePasswordSchema } from "@/lib/validations/auth.js";

export async function POST(request) {
  try {
    const sessionUser = await requireAuth();
    const body = await request.json();
    const parsed = changePasswordSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { id: sessionUser.id } });
    const valid = await verifyPassword(parsed.currentPassword, user?.passwordHash);
    if (!valid) {
      return fail("Current password is incorrect.", 400);
    }

    const newHash = await hashPassword(parsed.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    return ok({ message: "Password updated successfully." });
  } catch (err) {
    return handleApiError(err, "Failed to update password.");
  }
}
