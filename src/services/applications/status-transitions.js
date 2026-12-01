/**
 * Valid status transition rules for Applications.
 */

export const ALL_APPLICATION_STATUSES = [
  "APPLIED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
  "WITHDRAWN",
];

const RECRUITER_ALLOWED_TRANSITIONS = {
  APPLIED: ["UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "REJECTED"],
  UNDER_REVIEW: ["SHORTLISTED", "INTERVIEW", "SELECTED", "REJECTED"],
  SHORTLISTED: ["INTERVIEW", "SELECTED", "REJECTED", "UNDER_REVIEW"],
  INTERVIEW: ["SELECTED", "REJECTED", "SHORTLISTED"],
  SELECTED: ["INTERVIEW", "REJECTED"],
  REJECTED: ["UNDER_REVIEW", "SHORTLISTED"],
  WITHDRAWN: [], // Candidate withdrew — recruiter cannot override
};

const CANDIDATE_WITHDRAWABLE_STATUSES = [
  "APPLIED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
];

export function canRecruiterTransitionStatus(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;
  const allowed = RECRUITER_ALLOWED_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

export function canCandidateWithdraw(currentStatus) {
  return CANDIDATE_WITHDRAWABLE_STATUSES.includes(currentStatus);
}
