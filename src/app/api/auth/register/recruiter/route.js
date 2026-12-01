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
import { recruiterRegisterSchema } from "@/lib/validations/auth.js";
import { slugify } from "@/lib/utils.js";

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({ key: `reg:rec:${ip}`, limit: 10, windowMs: 60_000 });
    if (!rate.allowed) {
      return fail("Too many registration attempts. Please try again shortly.", 429);
    }

    const body = await request.json();
    const parsed = recruiterRegisterSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) {
      return fail("An account with this email already exists.", 409);
    }

    const passwordHash = await hashPassword(parsed.password);
    const rawVerifyToken = generateSecureToken();
    const tokenHash = hashToken(rawVerifyToken);
    const companySlug = slugify(parsed.companyName, true);

    const user = await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: parsed.companyName,
          slug: companySlug,
        },
      });

      const createdUser = await tx.user.create({
        data: {
          name: parsed.name,
          email: parsed.email,
          passwordHash,
          role: "RECRUITER",
          emailVerified: false,
          accountStatus: "ACTIVE",
          lastLoginAt: new Date(),
          recruiterProfile: {
            create: {
              companyId: company.id,
              designation: parsed.designation || "Recruiter",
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
          title: "Recruiter Account Ready",
          message: `Complete ${company.name}'s company profile and publish your first job opening.`,
          type: "SYSTEM",
          actionUrl: "/recruiter/company",
        },
      });

      return createdUser;
    });

    const emailResult = await sendTransactionalEmail({
      to: user.email,
      subject: "Verify your SmartHire recruiter account",
      devActionUrl: `/verify-email?token=${rawVerifyToken}`,
    });

    const { token, maxAgeSeconds } = await createSessionToken(user, false);
    await setSessionCookie(token, maxAgeSeconds);

    return created({
      user,
      redirectTo: "/recruiter/dashboard",
      emailVerification: {
        mode: emailResult.mode,
        devPreviewUrl: emailResult.devPreviewUrl,
      },
    });
  } catch (err) {
    return handleApiError(err, "Failed to register recruiter account.");
  }
}
