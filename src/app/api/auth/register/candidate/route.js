import { prisma } from "@/lib/db.js";
import { created, fail, handleApiError } from "@/lib/api-response.js";
import {
  createSessionToken,
  generateSecureToken,
  hashPassword,
  hashToken,
  setSessionCookie,
} from "@/lib/auth.js";
import { sendTransactionalEmail } from "@/lib/email.js";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit.js";
import { candidateRegisterSchema } from "@/lib/validations/auth.js";

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({ key: `reg:cand:${ip}`, limit: 10, windowMs: 60_000 });
    if (!rate.allowed) {
      return fail("Too many registration attempts. Please try again shortly.", 429);
    }

    const body = await request.json();
    const parsed = candidateRegisterSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) {
      return fail("An account with this email already exists.", 409);
    }

    const passwordHash = await hashPassword(parsed.password);
    const rawVerifyToken = generateSecureToken();
    const tokenHash = hashToken(rawVerifyToken);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: parsed.name,
          email: parsed.email,
          passwordHash,
          role: "CANDIDATE",
          emailVerified: false,
          accountStatus: "ACTIVE",
          lastLoginAt: new Date(),
          candidateProfile: {
            create: {
              profileCompletion: 10,
            },
          },
          emailVerificationTokens: {
            create: {
              tokenHash,
              expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
          },
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          emailVerified: true,
        },
      });

      await tx.notification.create({
        data: {
          userId: createdUser.id,
          title: "Welcome to SmartHire",
          message: "Complete your profile and upload a resume to get instant skill-based job matches.",
          type: "SYSTEM",
          actionUrl: "/candidate/profile",
        },
      });

      return createdUser;
    });

    const emailResult = await sendTransactionalEmail({
      to: user.email,
      subject: "Verify your SmartHire account",
      devActionUrl: `/verify-email?token=${rawVerifyToken}`,
    });

    const { token, maxAgeSeconds } = await createSessionToken(user, false);
    await setSessionCookie(token, maxAgeSeconds);

    return created({
      user,
      redirectTo: "/candidate/dashboard",
      emailVerification: {
        mode: emailResult.mode,
        devPreviewUrl: emailResult.devPreviewUrl,
      },
    });
  } catch (err) {
    return handleApiError(err, "Failed to register candidate account.");
  }
}
