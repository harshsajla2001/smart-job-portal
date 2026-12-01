import { SKILL_DICTIONARY } from "./skill-dictionary.js";

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Precompile boundary-safe regexes for every alias in the skill dictionary
const COMPILED_SKILL_PATTERNS = SKILL_DICTIONARY.map((entry) => {
  // Sort aliases longest-first so "react.js" checks cleanly alongside "react"
  const sortedAliases = [...entry.aliases].sort((a, b) => b.length - a.length);
  const patterns = sortedAliases.map((alias) => {
    const escaped = escapeRegex(alias.toLowerCase());
    return new RegExp(`(?:^|[^a-z0-9+#.])${escaped}(?=$|[^a-z0-9+#])`, "i");
  });
  return {
    canonical: entry.canonical,
    category: entry.category,
    patterns,
  };
});

/**
 * Extracts canonical normalized skills from plain resume text
 * using deterministic, boundary-safe keyword matching.
 *
 * @param {string} rawText
 * @returns {string[]} Deduplicated array of canonical skill names
 */
export function extractSkillsFromText(rawText) {
  if (!rawText || typeof rawText !== "string") {
    return [];
  }

  // Normalize line breaks and excessive whitespace while preserving punctuation
  const normalizedText = rawText.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ");
  if (!normalizedText.trim()) {
    return [];
  }

  const matched = [];
  for (const skill of COMPILED_SKILL_PATTERNS) {
    const found = skill.patterns.some((regex) => regex.test(normalizedText));
    if (found) {
      matched.push(skill.canonical);
    }
  }

  return matched;
}
