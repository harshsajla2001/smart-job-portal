import { getSessionUser } from "./auth.js";

export class AuthError extends Error {
  constructor(message, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

/**
 * Ensures the request is authenticated with an active account.
 */
export async function requireAuth() {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthError("Authentication required. Please log in.", 401);
  }
  if (user.accountStatus !== "ACTIVE") {
    throw new AuthError("Your account has been suspended. Contact an administrator.", 403);
  }
  return user;
}

/**
 * Ensures the authenticated user holds one of the allowed roles.
 * @param {string|string[]} allowedRoles
 */
export async function requireRole(allowedRoles) {
  const user = await requireAuth();
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  if (!roles.includes(user.role)) {
    throw new AuthError("You do not have permission to perform this action.", 403);
  }
  return user;
}

/**
 * Pure helper for unit testing role & ownership authorization logic.
 */
export function canAccessRole(user, allowedRoles) {
  if (!user || user.accountStatus !== "ACTIVE") return false;
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  return roles.includes(user.role);
}

/**
 * Checks whether a user owns a candidate resource, or is an authorized recruiter/admin.
 */
export function assertCandidateOwnership(user, candidateProfileId) {
  if (!user?.candidateProfile?.id || user.candidateProfile.id !== candidateProfileId) {
    throw new AuthError("Forbidden: you do not own this candidate resource.", 403);
  }
}

/**
 * Checks whether a recruiter owns a job (or user is ADMIN where permitted).
 */
export function assertRecruiterJobOwnership(user, jobRecruiterId, allowAdmin = false) {
  if (allowAdmin && user?.role === "ADMIN") return;
  if (!user?.recruiterProfile?.id || user.recruiterProfile.id !== jobRecruiterId) {
    throw new AuthError("Forbidden: you do not own this job listing.", 403);
  }
}
