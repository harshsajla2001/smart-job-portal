/**
 * Centralized, extensible skill dictionary for strictly rule-based
 * deterministic resume analysis and candidate matching.
 *
 * Each entry defines:
 *  - canonical: Official display name
 *  - category: Skill category
 *  - aliases: Lowercased variations/abbreviations (including canonical itself)
 */

export const SKILL_DICTIONARY = [
  // Frontend
  { canonical: "HTML", category: "Frontend", aliases: ["html", "html5", "hypertext markup language"] },
  { canonical: "CSS", category: "Frontend", aliases: ["css", "css3", "cascading style sheets"] },
  { canonical: "JavaScript", category: "Frontend", aliases: ["javascript", "js", "ecmascript", "es6", "es2015+"] },
  { canonical: "TypeScript", category: "Frontend", aliases: ["typescript", "ts"] },
  { canonical: "React", category: "Frontend", aliases: ["react", "react.js", "reactjs", "react js"] },
  { canonical: "Next.js", category: "Frontend", aliases: ["next.js", "nextjs", "next js"] },
  { canonical: "Redux", category: "Frontend", aliases: ["redux", "redux toolkit", "rtk"] },
  { canonical: "Tailwind CSS", category: "Frontend", aliases: ["tailwind css", "tailwindcss", "tailwind"] },
  { canonical: "Angular", category: "Frontend", aliases: ["angular", "angularjs", "angular.js"] },
  { canonical: "Vue", category: "Frontend", aliases: ["vue", "vue.js", "vuejs"] },
  { canonical: "Bootstrap", category: "Frontend", aliases: ["bootstrap", "bootstrap 5"] },
  { canonical: "Sass", category: "Frontend", aliases: ["sass", "scss"] },

  // Backend
  { canonical: "Node.js", category: "Backend", aliases: ["node.js", "nodejs", "node js", "node"] },
  { canonical: "Express", category: "Backend", aliases: ["express", "express.js", "expressjs"] },
  { canonical: "REST API", category: "Backend", aliases: ["rest api", "restful api", "restful apis", "rest apis", "rest"] },
  { canonical: "GraphQL", category: "Backend", aliases: ["graphql", "gql"] },
  { canonical: "Python", category: "Backend", aliases: ["python", "python3"] },
  { canonical: "Java", category: "Backend", aliases: ["java", "core java", "java ee", "jdk"] },
  { canonical: "PHP", category: "Backend", aliases: ["php", "php8"] },
  { canonical: "C#", category: "Backend", aliases: ["c#", "csharp", "c sharp", ".net", "dotnet", "asp.net"] },
  { canonical: "C++", category: "Backend", aliases: ["c++", "cpp"] },
  { canonical: "C", category: "Backend", aliases: ["c language", "c programming"] },
  { canonical: "Go", category: "Backend", aliases: ["golang", "go language"] },
  { canonical: "Django", category: "Backend", aliases: ["django"] },
  { canonical: "Flask", category: "Backend", aliases: ["flask"] },
  { canonical: "Spring Boot", category: "Backend", aliases: ["spring boot", "springboot", "spring"] },
  { canonical: "Laravel", category: "Backend", aliases: ["laravel"] },

  // Databases & ORMs
  { canonical: "MySQL", category: "Databases", aliases: ["mysql"] },
  { canonical: "PostgreSQL", category: "Databases", aliases: ["postgresql", "postgres", "psql"] },
  { canonical: "MongoDB", category: "Databases", aliases: ["mongodb", "mongo"] },
  { canonical: "Redis", category: "Databases", aliases: ["redis"] },
  { canonical: "SQL", category: "Databases", aliases: ["sql", "structured query language", "tsql", "pl/sql"] },
  { canonical: "Prisma", category: "Databases", aliases: ["prisma", "prisma orm"] },
  { canonical: "Mongoose", category: "Databases", aliases: ["mongoose"] },
  { canonical: "SQLite", category: "Databases", aliases: ["sqlite", "sqlite3"] },
  { canonical: "Firebase", category: "Databases", aliases: ["firebase", "firestore"] },

  // DevOps & Cloud
  { canonical: "Docker", category: "DevOps & Cloud", aliases: ["docker", "dockerfile", "docker compose"] },
  { canonical: "Kubernetes", category: "DevOps & Cloud", aliases: ["kubernetes", "k8s"] },
  { canonical: "AWS", category: "DevOps & Cloud", aliases: ["aws", "amazon web services", "ec2", "s3", "rds"] },
  { canonical: "Azure", category: "DevOps & Cloud", aliases: ["azure", "microsoft azure"] },
  { canonical: "GCP", category: "DevOps & Cloud", aliases: ["gcp", "google cloud", "google cloud platform"] },
  { canonical: "CI/CD", category: "DevOps & Cloud", aliases: ["ci/cd", "cicd", "github actions", "jenkins"] },
  { canonical: "Git", category: "DevOps & Cloud", aliases: ["git", "github", "gitlab", "bitbucket"] },
  { canonical: "Linux", category: "DevOps & Cloud", aliases: ["linux", "ubuntu", "bash", "shell scripting"] },
  { canonical: "Terraform", category: "DevOps & Cloud", aliases: ["terraform"] },
  { canonical: "Vercel", category: "DevOps & Cloud", aliases: ["vercel"] },
  { canonical: "Nginx", category: "DevOps & Cloud", aliases: ["nginx"] },

  // Testing
  { canonical: "Jest", category: "Testing", aliases: ["jest"] },
  { canonical: "Vitest", category: "Testing", aliases: ["vitest"] },
  { canonical: "Playwright", category: "Testing", aliases: ["playwright"] },
  { canonical: "Cypress", category: "Testing", aliases: ["cypress"] },
  { canonical: "Selenium", category: "Testing", aliases: ["selenium"] },
  { canonical: "Postman", category: "Testing", aliases: ["postman", "api testing"] },

  // CS Fundamentals & Other
  { canonical: "Data Structures", category: "Core CS", aliases: ["data structures", "dsa", "data structures and algorithms"] },
  { canonical: "Algorithms", category: "Core CS", aliases: ["algorithms", "algorithmic problem solving"] },
  { canonical: "Machine Learning", category: "Data & AI", aliases: ["machine learning", "ml", "scikit-learn"] },
  { canonical: "AI", category: "Data & AI", aliases: ["artificial intelligence", "generative ai", "ai"] },
  { canonical: "Cybersecurity", category: "Security", aliases: ["cybersecurity", "cyber security", "owasp", "infosec"] },
  { canonical: "Agile", category: "Methodology", aliases: ["agile", "agile methodology"] },
  { canonical: "Scrum", category: "Methodology", aliases: ["scrum"] },
  { canonical: "Figma", category: "Design", aliases: ["figma"] },
  { canonical: "UI/UX", category: "Design", aliases: ["ui/ux", "ui ux", "user experience", "user interface"] },
];

// Build fast lookup map: alias (lowercased) -> canonical skill name
const ALIAS_TO_CANONICAL = new Map();
for (const entry of SKILL_DICTIONARY) {
  ALIAS_TO_CANONICAL.set(entry.canonical.toLowerCase(), entry.canonical);
  for (const alias of entry.aliases) {
    ALIAS_TO_CANONICAL.set(alias.toLowerCase(), entry.canonical);
  }
}

/**
 * Normalizes a single skill string into its canonical name if known,
 * or returns a cleanly trimmed version if custom.
 */
export function normalizeSkill(rawSkill) {
  if (!rawSkill || typeof rawSkill !== "string") return "";
  const cleaned = rawSkill.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";

  const lower = cleaned.toLowerCase();
  if (ALIAS_TO_CANONICAL.has(lower)) {
    return ALIAS_TO_CANONICAL.get(lower);
  }

  // Strip trailing punctuation like periods or commas in phrases
  const stripped = lower.replace(/[.,;]+$/, "");
  if (ALIAS_TO_CANONICAL.has(stripped)) {
    return ALIAS_TO_CANONICAL.get(stripped);
  }

  return cleaned;
}

/**
 * Normalizes an array (or comma-separated string) of skills into
 * deduplicated canonical skill names while preserving order.
 */
export function normalizeSkillList(skills) {
  const arr = Array.isArray(skills)
    ? skills
    : typeof skills === "string"
      ? skills.split(",")
      : [];

  const seen = new Set();
  const result = [];
  for (const item of arr) {
    const normalized = normalizeSkill(String(item));
    const key = normalized.toLowerCase();
    if (normalized && !seen.has(key)) {
      seen.add(key);
      result.push(normalized);
    }
  }
  return result;
}

export function getAllCanonicalSkills() {
  return SKILL_DICTIONARY.map((s) => ({
    name: s.canonical,
    category: s.category,
  }));
}
