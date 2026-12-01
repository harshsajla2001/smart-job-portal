import { prisma } from "@/lib/db.js";
import { fail, handleApiError, ok } from "@/lib/api-response.js";
import { createSessionToken, setSessionCookie, verifyPassword } from "@/lib/auth.js";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit.js";
import { loginSchema } from "@/lib/validations/auth.js";

const ROLE_REDIRECTS = {
  CANDIDATE: "/candidate/dashboard",
  RECRUITER: "/recruiter/dashboard",
  ADMIN: "/admin/dashboard",
};

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({ key: `login:${ip}`, limit: 15, windowMs: 60_000 });
    if (!rate.allowed) {
      return fail("Too many login attempts. Please wait a minute before trying again.", 429);
    }

    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        role: true,
        accountStatus: true,
        emailVerified: true,
      },
    });

    if (!user) {
      return fail("Invalid email or password.", 401);
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      return fail("Invalid email or password.", 401);
    }

    if (user.accountStatus === "SUSPENDED") {
      return fail("Your account has been suspended. Please contact platform support.", 403);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const { token, maxAgeSeconds } = await createSessionToken(user, parsed.rememberMe);
    await setSessionCookie(token, maxAgeSeconds);

    return ok({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
      },
      redirectTo: ROLE_REDIRECTS[user.role] || "/",
    });
  } catch (err) {
    return handleApiError(err, "Login failed.");
  }
}
