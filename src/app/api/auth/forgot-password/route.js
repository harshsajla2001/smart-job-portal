import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { generateSecureToken, hashToken } from "@/lib/auth.js";
import { sendTransactionalEmail } from "@/lib/email.js";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit.js";
import { forgotPasswordSchema } from "@/lib/validations/auth.js";

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({ key: `forgot:${ip}`, limit: 6, windowMs: 60_000 });
    if (!rate.allowed) {
      return fail("Too many password reset requests. Please try again later.", 429);
    }

    const body = await request.json();
    const { email } = forgotPasswordSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { email } });
    let devPreviewUrl = null;

    if (user && user.accountStatus === "ACTIVE") {
      const rawToken = generateSecureToken();
      const tokenHash = hashToken(rawToken);

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
        },
      });

      const emailRes = await sendTransactionalEmail({
        to: user.email,
        subject: "Reset your SmartHire password",
        devActionUrl: `/reset-password?token=${rawToken}`,
      });

      if (process.env.NODE_ENV !== "production") {
        devPreviewUrl = emailRes.devPreviewUrl;
      }
    }

    return ok({
      message: "If an active account exists with that email, a password reset link has been generated.",
      devPreviewUrl,
    });
  } catch (err) {
    return handleApiError(err, "Unable to process password reset request.");
  }
}
