import bcrypt from "bcryptjs";
import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./db.js";

export const SESSION_COOKIE_NAME = "smarthire_session";
const BCRYPT_ROUNDS = 12;

function getJwtSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET environment variable must be configured in production.");
    }
    return new TextEncoder().encode("dev-only-smarthire-fallback-secret-change-in-env");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password, passwordHash) {
  if (!password || !passwordHash) return false;
  return bcrypt.compare(password, passwordHash);
}

export function generateSecureToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function hashToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function createSessionToken(user, rememberMe = false) {
  const expiresIn = rememberMe ? "30d" : "7d";
  const maxAgeSeconds = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7;

  const token = await new SignJWT({
    sub: user.id,
    role: user.role,
    email: user.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getJwtSecret());

  return { token, maxAgeSeconds };
}

export async function verifySessionToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload;
  } catch {
    return null;
  }
}

function shouldUseSecureCookie() {
  if (process.env.VERCEL === "1") return true;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  return appUrl.startsWith("https://");
}

export async function setSessionCookie(token, maxAgeSeconds) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
  });
}

/**
 * Reads the current session cookie, verifies JWT, and loads the live user record
 * from MySQL (checking accountStatus === "ACTIVE").
 */
export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload?.sub) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        accountStatus: true,
        lastLoginAt: true,
        createdAt: true,
        candidateProfile: {
          select: { id: true, headline: true, photoUrl: true, profileCompletion: true },
        },
        recruiterProfile: {
          select: {
            id: true,
            companyId: true,
            designation: true,
            company: { select: { id: true, name: true, slug: true, logoUrl: true } },
          },
        },
      },
    });

    if (!user || user.accountStatus !== "ACTIVE") {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}
