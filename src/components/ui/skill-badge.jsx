import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "./badge.jsx";

export function SkillBadge({ skill, type = "default", className }) {
  if (type === "matched") {
    return (
      <Badge variant="success" className={className}>
        <CheckCircle2 className="h-3 w-3" />
        {skill}
      </Badge>
    );
  }

  if (type === "missing") {
    return (
      <Badge variant="danger" className={className}>
        <XCircle className="h-3 w-3" />
        {skill}
      </Badge>
    );
  }

  if (type === "required") {
    return (
      <Badge variant="primary" className={className}>
        {skill}
      </Badge>
    );
  }

  return (
    <Badge variant="default" className={className}>
      {skill}
    </Badge>
  );
}
