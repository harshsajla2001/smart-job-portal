import { Badge } from "./badge.jsx";
import {
  APPLICATION_STATUS_LABELS,
  JOB_STATUS_LABELS,
} from "@/lib/utils.js";

const STATUS_VARIANTS = {
  // Application statuses
  APPLIED: "info",
  UNDER_REVIEW: "warning",
  SHORTLISTED: "primary",
  INTERVIEW: "primary",
  SELECTED: "success",
  REJECTED: "danger",
  WITHDRAWN: "default",
  // Job statuses
  DRAFT: "default",
  PUBLISHED: "success",
  CLOSED: "warning",
  MODERATED_CLOSED: "danger",
  // Account statuses
  ACTIVE: "success",
  SUSPENDED: "danger",
  // Resume processing
  PENDING: "warning",
  COMPLETED: "success",
  NO_TEXT_FOUND: "warning",
  FAILED: "danger",
};

export function StatusBadge({ status, className }) {
  const label =
    APPLICATION_STATUS_LABELS[status] ||
    JOB_STATUS_LABELS[status] ||
    String(status || "").replace(/_/g, " ");

  return (
    <Badge variant={STATUS_VARIANTS[status] || "default"} className={className}>
      {label}
    </Badge>
  );
}
