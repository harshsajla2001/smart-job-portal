import { Calculator, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { SkillBadge } from "@/components/ui/skill-badge.jsx";

export function MatchScoreCard({ match, title = "Rule-Based Resume Skill Match" }) {
  if (!match) return null;

  const pct = match.matchPercentage;
  const ringColor =
    pct === null
      ? "text-muted-foreground border-border"
      : pct >= 75
        ? "text-emerald-600 border-emerald-500 bg-emerald-500/10"
        : pct >= 45
          ? "text-amber-600 border-amber-500 bg-amber-500/10"
          : "text-rose-600 border-rose-500 bg-rose-500/10";

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Calculator className="h-4 w-4 text-primary" />
            {title}
          </CardTitle>
          <span className="text-xs font-medium text-muted-foreground">
            Deterministic Skill Comparison
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-border bg-muted/40 p-4">
          <div
            className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border-4 font-bold ${ringColor}`}
          >
            <span className="text-xl leading-none">{pct !== null ? `${pct}%` : "N/A"}</span>
            <span className="mt-0.5 text-[10px] font-medium uppercase">Match</span>
          </div>

          <div className="space-y-1 text-sm">
            <p className="font-semibold text-foreground">
              {match.hasRequiredSkills
                ? `${match.matchedCount} of ${match.totalRequired} required skills matched`
                : "No required skills listed for this job"}
            </p>
            <p className="font-mono text-xs text-muted-foreground">{match.formulaText}</p>
            <p className="flex items-start gap-1.5 pt-1 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              Informational reference only — calculated strictly by comparing normalized resume
              keywords against required job skills.
            </p>
          </div>
        </div>

        {match.hasRequiredSkills && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Matched Required Skills ({match.matchedSkills?.length || 0})
              </p>
              {match.matchedSkills?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {match.matchedSkills.map((s) => (
                    <SkillBadge key={s} skill={s} type="matched" />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">None of the required skills detected.</p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Missing Required Skills ({match.missingSkills?.length || 0})
              </p>
              {match.missingSkills?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {match.missingSkills.map((s) => (
                    <SkillBadge key={s} skill={s} type="missing" />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-emerald-600 font-medium">
                  All required skills are present in this resume!
                </p>
              )}
            </div>
          </div>
        )}

        {(match.matchedPreferredSkills?.length > 0 || match.missingPreferredSkills?.length > 0) && (
          <div className="border-t border-border pt-3 space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              Preferred Skills (Bonus — excluded from score)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(match.matchedPreferredSkills || []).map((s) => (
                <SkillBadge key={`pref-m-${s}`} skill={s} type="matched" />
              ))}
              {(match.missingPreferredSkills || []).map((s) => (
                <SkillBadge key={`pref-x-${s}`} skill={s} />
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
