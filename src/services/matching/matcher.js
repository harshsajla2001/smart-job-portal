import { normalizeSkill, normalizeSkillList } from "./skill-dictionary.js";

/**
 * Deterministic, strictly rule-based skill matcher.
 * Formula: Match Percentage = (Matched Required Skills / Total Required Skills) * 100
 *
 * Never considers protected characteristics (name, age, gender, etc.)
 * and never treats preferred skills as required skills.
 *
 * @param {Object} params
 * @param {string[]} params.resumeSkills - Skills extracted from resume (or candidate profile fallback)
 * @param {string[]} params.requiredSkills - Job's explicit required skills
 * @param {string[]} [params.preferredSkills=[]] - Job's optional preferred skills
 */
export function calculateSkillMatch({
  resumeSkills = [],
  requiredSkills = [],
  preferredSkills = [],
}) {
  const normalizedResumeSkills = normalizeSkillList(resumeSkills);
  const resumeSkillSet = new Set(normalizedResumeSkills.map((s) => s.toLowerCase()));

  // Deduplicate required skills by normalized key while keeping readable display labels
  const requiredMap = new Map();
  for (const skill of requiredSkills || []) {
    const normalized = normalizeSkill(String(skill));
    const key = normalized.toLowerCase();
    if (normalized && !requiredMap.has(key)) {
      requiredMap.set(key, normalized);
    }
  }

  const matchedSkills = [];
  const missingSkills = [];

  for (const [key, label] of requiredMap.entries()) {
    if (resumeSkillSet.has(key)) {
      matchedSkills.push(label);
    } else {
      missingSkills.push(label);
    }
  }

  // Preferred skills evaluated separately (informational only)
  const preferredMap = new Map();
  for (const skill of preferredSkills || []) {
    const normalized = normalizeSkill(String(skill));
    const key = normalized.toLowerCase();
    if (normalized && !requiredMap.has(key) && !preferredMap.has(key)) {
      preferredMap.set(key, normalized);
    }
  }

  const matchedPreferredSkills = [];
  const missingPreferredSkills = [];
  for (const [key, label] of preferredMap.entries()) {
    if (resumeSkillSet.has(key)) {
      matchedPreferredSkills.push(label);
    } else {
      missingPreferredSkills.push(label);
    }
  }

  const totalRequired = requiredMap.size;
  const matchedCount = matchedSkills.length;
  const missingCount = missingSkills.length;

  const hasRequiredSkills = totalRequired > 0;
  const matchPercentage = hasRequiredSkills
    ? Math.round((matchedCount / totalRequired) * 100)
    : null;

  return {
    hasRequiredSkills,
    matchPercentage,
    matchedSkills,
    missingSkills,
    totalRequired,
    matchedCount,
    missingCount,
    matchedPreferredSkills,
    missingPreferredSkills,
    resumeSkillsCount: normalizedResumeSkills.length,
    formulaText: hasRequiredSkills
      ? `(${matchedCount} ÷ ${totalRequired}) × 100 = ${matchPercentage}%`
      : "No required skills specified for this job.",
  };
}
