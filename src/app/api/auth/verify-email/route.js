import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { generateSecureToken, hashToken } from "@/lib/auth.js";
import { requireAuth } from "@/lib/permissions.js";
import { sendTransactionalEmail } from "@/lib/email.js";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));

    // Case 1: Verify using a token
    if (body.token) {
      const tokenHash = hashToken(String(body.token));
      const record = await prisma.emailVerificationToken.findUnique({
        where: { tokenHash },
      });

      if (!record || record.usedAt || record.expiresAt < new Date()) {
        return fail("Verification link is invalid or expired.", 400);
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: record.userId },
          data: { emailVerified: true, emailVerifiedAt: new Date() },
        }),
        prisma.emailVerificationToken.update({
          where: { id: record.id },
          data: { usedAt: new Date() },
        }),
      ]);

      return ok({ message: "Email verified successfully." });
    }

    // Case 2: Resend verification link for logged-in user
    const user = await requireAuth();
    if (user.emailVerified) {
      return ok({ message: "Your email is already verified." });
    }

    const rawToken = generateSecureToken();
    const tokenHash = hashToken(rawToken);
    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const emailRes = await sendTransactionalEmail({
      to: user.email,
      subject: "Verify your SmartHire email",
      devActionUrl: `/verify-email?token=${rawToken}`,
    });

    return ok({
      message: "Verification link sent.",
      devPreviewUrl: process.env.NODE_ENV !== "production" ? emailRes.devPreviewUrl : null,
    });
  } catch (err) {
    return handleApiError(err, "Email verification failed.");
  }
}
