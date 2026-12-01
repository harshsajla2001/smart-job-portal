import { describe, it, expect } from "vitest";
import { normalizeSkill, normalizeSkillList } from "@/services/matching/skill-dictionary.js";
import { extractSkillsFromText } from "@/services/matching/skill-extractor.js";
import { calculateSkillMatch } from "@/services/matching/matcher.js";

describe("Skill Normalization", () => {
  it("normalizes common variations and aliases accurately", () => {
    expect(normalizeSkill("React.js")).toBe("React");
    expect(normalizeSkill("ReactJS")).toBe("React");
    expect(normalizeSkill("NodeJS")).toBe("Node.js");
    expect(normalizeSkill("NextJS")).toBe("Next.js");
    expect(normalizeSkill("JS")).toBe("JavaScript");
    expect(normalizeSkill("HTML5")).toBe("HTML");
    expect(normalizeSkill("CSS3")).toBe("CSS");
    expect(normalizeSkill("Postgres")).toBe("PostgreSQL");
    expect(normalizeSkill("RESTful API")).toBe("REST API");
  });

  it("deduplicates normalized skill lists preserving canonical order", () => {
    const list = normalizeSkillList(["ReactJS", "React.js", "js", "JavaScript", "MySQL"]);
    expect(list).toEqual(["React", "JavaScript", "MySQL"]);
  });
});

describe("Deterministic Skill Extraction", () => {
  it("extracts skills from resume text without false positive substring matches", () => {
    const text = `
      Experienced developer working with JavaScript, ReactJS, Next.js, MongoDB, and Prisma ORM.
      Built RESTful API endpoints and deployed with GitHub and Docker.
    `;
    const extracted = extractSkillsFromText(text);

    expect(extracted).toContain("JavaScript");
    expect(extracted).toContain("React");
    expect(extracted).toContain("Next.js");
    expect(extracted).toContain("MongoDB");
    expect(extracted).toContain("Prisma");
    expect(extracted).toContain("REST API");
    expect(extracted).toContain("Git");
    expect(extracted).toContain("Docker");

    // Must NOT falsely match Java from JavaScript or Go from MongoDB
    expect(extracted).not.toContain("Java");
    expect(extracted).not.toContain("Go");
    expect(extracted).not.toContain("C");
  });

  it("handles C++ and C# symbols safely", () => {
    const text = "Proficient in C++, C#, and .NET Core development.";
    const extracted = extractSkillsFromText(text);
    expect(extracted).toContain("C++");
    expect(extracted).toContain("C#");
  });
});

describe("Rule-Based Skill Matching Formula", () => {
  it("computes exact (Matched / Total Required) * 100 percentage", () => {
    const result = calculateSkillMatch({
      resumeSkills: ["React", "JavaScript", "MySQL", "Git"],
      requiredSkills: ["React", "JavaScript", "Node.js", "MySQL", "Git"],
    });

    expect(result.hasRequiredSkills).toBe(true);
    expect(result.totalRequired).toBe(5);
    expect(result.matchedCount).toBe(4);
    expect(result.missingCount).toBe(1);
    expect(result.matchPercentage).toBe(80);
    expect(result.matchedSkills).toEqual(["React", "JavaScript", "MySQL", "Git"]);
    expect(result.missingSkills).toEqual(["Node.js"]);
  });

  it("handles zero required skills without dividing by zero", () => {
    const result = calculateSkillMatch({
      resumeSkills: ["React", "MySQL"],
      requiredSkills: [],
    });

    expect(result.hasRequiredSkills).toBe(false);
    expect(result.matchPercentage).toBeNull();
    expect(result.totalRequired).toBe(0);
  });

  it("evaluates preferred skills separately without inflating required match score", () => {
    const result = calculateSkillMatch({
      resumeSkills: ["React", "Docker", "Jest"],
      requiredSkills: ["React", "Node.js"],
      preferredSkills: ["Docker", "Jest", "Redis"],
    });

    expect(result.matchPercentage).toBe(50);
    expect(result.matchedPreferredSkills).toEqual(["Docker", "Jest"]);
    expect(result.missingPreferredSkills).toEqual(["Redis"]);
  });
});
