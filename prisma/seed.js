import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "fs/promises";
import path from "path";
import { extractSkillsFromText } from "../src/services/matching/skill-extractor.js";
import { calculateSkillMatch } from "../src/services/matching/matcher.js";
import { normalizeSkill } from "../src/services/matching/skill-dictionary.js";

const prisma = new PrismaClient();

/**
 * Generates a minimal valid PDF buffer containing the given text lines
 * so seeded resumes can be downloaded and re-parsed deterministically.
 */
function buildSimplePdfBuffer(lines) {
  const escaped = lines
    .map((line, i) => {
      const safe = String(line).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
      const y = 740 - i * 18;
      return `BT /F1 11 Tf 50 ${y} Td (${safe}) Tj ET`;
    })
    .join("\n");

  const streamContent = `${escaped}\n`;
  const objs = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}endstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objs) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

async function main() {
  console.log("Seeding SmartHire database...");

  const existingAdmin = await prisma.user.findUnique({
    where: { email: process.env.ADMIN_SEED_EMAIL || "admin@smarthire.dev" },
  });

  if (existingAdmin) {
    console.log("Seed data already exists. Skipping duplicate seed.");
    return;
  }

  const adminPasswordHash = await bcrypt.hash(process.env.ADMIN_SEED_PASSWORD || "Admin@12345", 12);
  const candidatePasswordHash = await bcrypt.hash("Candidate@123", 12);
  const recruiterPasswordHash = await bcrypt.hash("Recruiter@123", 12);

  // 1. Admin User
  const admin = await prisma.user.create({
    data: {
      name: "Harsh Sajla (Admin)",
      email: process.env.ADMIN_SEED_EMAIL || "admin@smarthire.dev",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });

  // 2. Companies & Recruiters
  const technova = await prisma.company.create({
    data: {
      name: "TechNova Solutions",
      slug: "technova-solutions",
      website: "https://technova.example.com",
      industry: "Software & SaaS",
      size: "201–500 employees",
      location: "Bengaluru, India",
      description:
        "TechNova Solutions builds cloud-native enterprise SaaS products for modern engineering teams across APAC and Europe.",
      linkedinUrl: "https://linkedin.com/company/technova-solutions",
      isVerified: true,
    },
  });

  const cloudpulse = await prisma.company.create({
    data: {
      name: "CloudPulse Systems",
      slug: "cloudpulse-systems",
      website: "https://cloudpulse.example.com",
      industry: "Cloud Infrastructure & DevOps",
      size: "51–200 employees",
      location: "Hyderabad, India",
      description:
        "CloudPulse Systems provides observability, Kubernetes automation, and developer reliability tooling for high-growth startups.",
      linkedinUrl: "https://linkedin.com/company/cloudpulse-systems",
      isVerified: true,
    },
  });

  const finedge = await prisma.company.create({
    data: {
      name: "FinEdge Labs",
      slug: "finedge-labs",
      website: "https://finedgelabs.example.com",
      industry: "FinTech",
      size: "501–1000 employees",
      location: "Pune, India",
      description:
        "FinEdge Labs develops secure payment gateways, real-time fraud detection dashboards, and digital banking APIs.",
      linkedinUrl: "https://linkedin.com/company/finedge-labs",
      isVerified: true,
    },
  });

  const recruiter1User = await prisma.user.create({
    data: {
      name: "Ananya Verma",
      email: "ananya.verma@technova.io",
      passwordHash: recruiterPasswordHash,
      role: "RECRUITER",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      recruiterProfile: {
        create: {
          companyId: technova.id,
          designation: "Technical Talent Lead",
          phone: "+91 98765 11001",
          bio: "Hiring full-stack and frontend engineers at TechNova Solutions.",
        },
      },
    },
    include: { recruiterProfile: true },
  });

  const recruiter2User = await prisma.user.create({
    data: {
      name: "Rohan Mehta",
      email: "rohan.mehta@cloudpulse.in",
      passwordHash: recruiterPasswordHash,
      role: "RECRUITER",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      recruiterProfile: {
        create: {
          companyId: cloudpulse.id,
          designation: "Engineering Hiring Manager",
          phone: "+91 98765 22002",
          bio: "Building resilient cloud & DevOps engineering teams.",
        },
      },
    },
    include: { recruiterProfile: true },
  });

  const recruiter3User = await prisma.user.create({
    data: {
      name: "Kavita Iyer",
      email: "kavita.iyer@finedgelabs.com",
      passwordHash: recruiterPasswordHash,
      role: "RECRUITER",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      recruiterProfile: {
        create: {
          companyId: finedge.id,
          designation: "Senior People Partner",
          phone: "+91 98765 33003",
          bio: "Recruiting backend, QA, and security specialists for FinEdge Labs.",
        },
      },
    },
    include: { recruiterProfile: true },
  });

  // 3. Jobs
  const jobSpecs = [
    {
      title: "Full Stack Next.js Developer",
      slug: "full-stack-nextjs-developer-technova",
      companyId: technova.id,
      recruiterId: recruiter1User.recruiterProfile.id,
      location: "Bengaluru, India",
      workMode: "HYBRID",
      employmentType: "FULL_TIME",
      experienceMin: 1,
      experienceMax: 3,
      salaryMin: 800000,
      salaryMax: 1400000,
      category: "Full Stack Development",
      status: "PUBLISHED",
      description:
        "Join TechNova Solutions to build scalable web applications using Next.js, React, Node.js, and MySQL with Prisma ORM. You will collaborate closely with product designers and backend engineers to ship fast, accessible features.",
      responsibilities:
        "- Develop responsive user interfaces with React, Next.js, and Tailwind CSS\n- Design and maintain REST APIs using Next.js Route Handlers and Node.js\n- Write clean relational queries with Prisma ORM and MySQL\n- Participate in code reviews and automated testing",
      requiredSkills: ["React", "Next.js", "JavaScript", "Node.js", "MySQL", "Git"],
      preferredSkills: ["Prisma", "Tailwind CSS", "REST API", "Jest"],
    },
    {
      title: "Frontend React Engineer",
      slug: "frontend-react-engineer-technova",
      companyId: technova.id,
      recruiterId: recruiter1User.recruiterProfile.id,
      location: "Remote",
      workMode: "REMOTE",
      employmentType: "FULL_TIME",
      experienceMin: 1,
      experienceMax: 4,
      salaryMin: 700000,
      salaryMax: 1200000,
      category: "Frontend Development",
      status: "PUBLISHED",
      description:
        "We are looking for a Frontend Engineer passionate about design systems, component architecture, and web performance to shape TechNova's SaaS dashboard.",
      responsibilities:
        "- Build reusable accessible UI components in React and Tailwind CSS\n- Manage client state cleanly with Redux or React hooks\n- Collaborate with UX designers in Figma\n- Write component and end-to-end tests",
      requiredSkills: ["HTML", "CSS", "JavaScript", "React", "Tailwind CSS", "Git"],
      preferredSkills: ["Next.js", "TypeScript", "Figma", "Playwright"],
    },
    {
      title: "Backend Node.js & MySQL Engineer",
      slug: "backend-nodejs-mysql-engineer-finedge",
      companyId: finedge.id,
      recruiterId: recruiter3User.recruiterProfile.id,
      location: "Pune, India",
      workMode: "ONSITE",
      employmentType: "FULL_TIME",
      experienceMin: 2,
      experienceMax: 5,
      salaryMin: 1000000,
      salaryMax: 1800000,
      category: "Backend Development",
      status: "PUBLISHED",
      description:
        "FinEdge Labs seeks a Backend Engineer to build high-reliability financial APIs, transaction pipelines, and database integrations.",
      responsibilities:
        "- Architect REST APIs in Node.js and Express\n- Optimize MySQL schemas, indexes, and transactional workflows\n- Implement secure authentication and role-based access control\n- Document and test APIs with Postman and Vitest",
      requiredSkills: ["Node.js", "Express", "JavaScript", "MySQL", "REST API", "SQL"],
      preferredSkills: ["Prisma", "Redis", "Docker", "Postman"],
    },
    {
      title: "Cloud & DevOps Engineer",
      slug: "cloud-devops-engineer-cloudpulse",
      companyId: cloudpulse.id,
      recruiterId: recruiter2User.recruiterProfile.id,
      location: "Hyderabad, India",
      workMode: "HYBRID",
      employmentType: "FULL_TIME",
      experienceMin: 2,
      experienceMax: 5,
      salaryMin: 1100000,
      salaryMax: 1900000,
      category: "DevOps & Cloud",
      status: "PUBLISHED",
      description:
        "Help CloudPulse Systems automate multi-cluster Kubernetes deployments, CI/CD pipelines, and Linux cloud infrastructure.",
      responsibilities:
        "- Build and maintain CI/CD pipelines with GitHub Actions\n- Containerize microservices with Docker and orchestrate on Kubernetes\n- Manage AWS cloud infrastructure using Terraform\n- Monitor Linux system reliability and security",
      requiredSkills: ["Docker", "Kubernetes", "AWS", "Linux", "CI/CD", "Git"],
      preferredSkills: ["Terraform", "Nginx", "Python"],
    },
    {
      title: "Software Engineering Intern (Web)",
      slug: "software-engineering-intern-technova",
      companyId: technova.id,
      recruiterId: recruiter1User.recruiterProfile.id,
      location: "Bengaluru, India",
      workMode: "HYBRID",
      employmentType: "INTERNSHIP",
      experienceMin: 0,
      experienceMax: 1,
      salaryMin: 240000,
      salaryMax: 360000,
      category: "Software Engineering",
      status: "PUBLISHED",
      description:
        "A 6-month structured internship for BCA/B.Tech students eager to learn production Next.js, JavaScript, SQL, and Git workflows with senior mentors.",
      responsibilities:
        "- Assist in building frontend components and API endpoints\n- Write unit tests and bug fixes\n- Learn agile sprint rituals and code reviews",
      requiredSkills: ["HTML", "CSS", "JavaScript", "React", "Git"],
      preferredSkills: ["Next.js", "MySQL", "Tailwind CSS"],
    },
    {
      title: "Python & Data Analytics Developer",
      slug: "python-data-analytics-developer-finedge",
      companyId: finedge.id,
      recruiterId: recruiter3User.recruiterProfile.id,
      location: "Pune, India",
      workMode: "HYBRID",
      employmentType: "FULL_TIME",
      experienceMin: 1,
      experienceMax: 3,
      salaryMin: 850000,
      salaryMax: 1400000,
      category: "Data & Analytics",
      status: "PUBLISHED",
      description:
        "Build deterministic reporting pipelines, SQL analytics views, and Python data processing services for FinEdge's merchant insights team.",
      responsibilities:
        "- Write clean Python ETL scripts and Django/Flask internal services\n- Query PostgreSQL and MySQL analytical datasets\n- Collaborate with product teams on KPI dashboards",
      requiredSkills: ["Python", "SQL", "PostgreSQL", "Git"],
      preferredSkills: ["Django", "Docker", "REST API"],
    },
    {
      title: "QA Automation Engineer",
      slug: "qa-automation-engineer-cloudpulse",
      companyId: cloudpulse.id,
      recruiterId: recruiter2User.recruiterProfile.id,
      location: "Remote",
      workMode: "REMOTE",
      employmentType: "FULL_TIME",
      experienceMin: 1,
      experienceMax: 4,
      salaryMin: 700000,
      salaryMax: 1150000,
      category: "Quality Assurance",
      status: "PUBLISHED",
      description:
        "Own end-to-end test automation, API regression suites, and release quality gates for CloudPulse web consoles.",
      responsibilities:
        "- Build Playwright and Cypress browser test suites\n- Automate REST API validation with Postman and Vitest\n- Integrate automated checks into CI/CD pipelines",
      requiredSkills: ["JavaScript", "Playwright", "Postman", "Git", "CI/CD"],
      preferredSkills: ["Cypress", "Vitest", "TypeScript"],
    },
    {
      title: "Application Security Analyst",
      slug: "application-security-analyst-finedge",
      companyId: finedge.id,
      recruiterId: recruiter3User.recruiterProfile.id,
      location: "Mumbai, India",
      workMode: "ONSITE",
      employmentType: "FULL_TIME",
      experienceMin: 2,
      experienceMax: 5,
      salaryMin: 1200000,
      salaryMax: 2000000,
      category: "Cybersecurity",
      status: "PUBLISHED",
      description:
        "Protect FinEdge Labs' APIs and web platforms through OWASP audits, secure SDLC reviews, and threat modeling.",
      responsibilities:
        "- Perform web and API vulnerability assessments\n- Review authentication, RBAC, and SQL queries\n- Guide engineering teams on OWASP remediation",
      requiredSkills: ["Cybersecurity", "REST API", "Linux", "SQL", "Git"],
      preferredSkills: ["Docker", "AWS", "Python"],
    },
    {
      title: "Senior Java Spring Boot Architect (Draft)",
      slug: "senior-java-spring-boot-architect-finedge",
      companyId: finedge.id,
      recruiterId: recruiter3User.recruiterProfile.id,
      location: "Pune, India",
      workMode: "HYBRID",
      employmentType: "FULL_TIME",
      experienceMin: 5,
      experienceMax: 9,
      salaryMin: 2200000,
      salaryMax: 3200000,
      category: "Backend Development",
      status: "DRAFT",
      description:
        "Draft listing for a principal backend architect leading Java Spring Boot ledger microservices.",
      responsibilities: "- Architect core payment settlement services\n- Mentor backend engineers",
      requiredSkills: ["Java", "Spring Boot", "PostgreSQL", "Docker", "Kubernetes"],
      preferredSkills: ["AWS", "Redis"],
    },
    {
      title: "UI/UX Product Designer (Closed)",
      slug: "ui-ux-product-designer-technova-closed",
      companyId: technova.id,
      recruiterId: recruiter1User.recruiterProfile.id,
      location: "Bengaluru, India",
      workMode: "HYBRID",
      employmentType: "FULL_TIME",
      experienceMin: 2,
      experienceMax: 4,
      salaryMin: 900000,
      salaryMax: 1500000,
      category: "UI/UX Design",
      status: "CLOSED",
      description: "Previous opening for a SaaS product designer (role filled).",
      responsibilities: "- Design Figma prototypes and design tokens",
      requiredSkills: ["Figma", "UI/UX", "HTML", "CSS"],
      preferredSkills: ["Tailwind CSS"],
    },
  ];

  const createdJobs = [];
  for (const spec of jobSpecs) {
    const job = await prisma.job.create({
      data: {
        title: spec.title,
        slug: spec.slug,
        companyId: spec.companyId,
        recruiterId: spec.recruiterId,
        description: spec.description,
        responsibilities: spec.responsibilities,
        location: spec.location,
        workMode: spec.workMode,
        employmentType: spec.employmentType,
        experienceMin: spec.experienceMin,
        experienceMax: spec.experienceMax,
        salaryMin: spec.salaryMin,
        salaryMax: spec.salaryMax,
        salaryCurrency: "INR",
        category: spec.category,
        status: spec.status,
        publishedAt: spec.status === "PUBLISHED" ? new Date() : null,
        expiresAt:
          spec.status === "PUBLISHED"
            ? new Date(Date.now() + 45 * 24 * 60 * 60 * 1000)
            : null,
        viewsCount: spec.status === "PUBLISHED" ? Math.floor(Math.random() * 140) + 25 : 0,
        skills: {
          create: [
            ...spec.requiredSkills.map((s) => ({
              name: s,
              normalizedName: normalizeSkill(s),
              isRequired: true,
            })),
            ...spec.preferredSkills.map((s) => ({
              name: s,
              normalizedName: normalizeSkill(s),
              isRequired: false,
            })),
          ],
        },
      },
      include: { skills: true },
    });
    createdJobs.push(job);
  }

  // 4. Candidates + Profiles + Resumes
  const storageDir = path.resolve(process.cwd(), process.env.LOCAL_STORAGE_DIR || "./storage/resumes", "seed");
  await fs.mkdir(storageDir, { recursive: true });

  const aaravResumeLines = [
    "AARAV SHARMA - Full Stack Web Developer",
    "Location: Dehradun / Bengaluru, India | BCA Graduate",
    "SUMMARY: Enthusiastic full-stack developer experienced in React, Next.js, JavaScript, Node.js, and MySQL.",
    "SKILLS: HTML5, CSS3, JavaScript, ReactJS, NextJS, NodeJS, Express, MySQL, Prisma ORM, Tailwind CSS, Git, RESTful API, Postman.",
    "PROJECTS: Smart Job Portal built with Next.js App Router, MySQL, Prisma, and deterministic resume skill matching.",
    "EXPERIENCE: Web Development Intern at BrightCode Studio (Built React components and REST APIs).",
  ];
  const aaravPdf = buildSimplePdfBuffer(aaravResumeLines);
  const aaravKey = "seed/aarav-sharma-resume-v1.pdf";
  await fs.writeFile(path.join(storageDir, "aarav-sharma-resume-v1.pdf"), aaravPdf);
  const aaravText = aaravResumeLines.join("\n");
  const aaravExtractedSkills = extractSkillsFromText(aaravText);

  const aaravUser = await prisma.user.create({
    data: {
      name: "Aarav Sharma",
      email: "aarav.sharma@example.com",
      passwordHash: candidatePasswordHash,
      role: "CANDIDATE",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      candidateProfile: {
        create: {
          headline: "Full Stack Developer | Next.js, React, Node.js & MySQL",
          phone: "+91 98111 44550",
          location: "Bengaluru, India",
          summary:
            "BCA graduate and full-stack developer passionate about building clean, database-driven web applications with Next.js, React, Node.js, and MySQL.",
          linkedinUrl: "https://linkedin.com/in/aarav-sharma-dev",
          githubUrl: "https://github.com/aarav-sharma-dev",
          portfolioUrl: "https://aaravsharma.dev",
          preferredEmploymentType: "FULL_TIME",
          preferredWorkMode: "HYBRID",
          preferredLocations: ["Bengaluru", "Remote", "Delhi NCR"],
          desiredRole: "Full Stack Developer",
          expectedSalary: "8 – 12 LPA",
          availability: "Immediate",
          profileCompletion: 100,
          skills: {
            create: ["React", "Next.js", "JavaScript", "Node.js", "MySQL", "Prisma", "Tailwind CSS", "Git", "REST API"].map(
              (s) => ({ name: s, normalizedName: normalizeSkill(s) })
            ),
          },
          educations: {
            create: [
              {
                institution: "Uttaranchal University, Dehradun",
                degree: "Bachelor of Computer Applications (BCA)",
                fieldOfStudy: "Computer Applications",
                startDate: "2023",
                endDate: "2026",
                description: "Focused on Web Engineering, DBMS, Data Structures, and Software Engineering.",
              },
            ],
          },
          experiences: {
            create: [
              {
                company: "BrightCode Studio",
                role: "Web Development Intern",
                employmentType: "INTERNSHIP",
                startDate: "2025-06",
                endDate: "2025-11",
                description:
                  "Built responsive React dashboards, integrated REST APIs, and wrote MySQL queries.",
              },
            ],
          },
          projects: {
            create: [
              {
                name: "Smart Job Portal with Resume Analysis",
                description:
                  "Full-stack recruitment portal built with Next.js App Router, Prisma ORM, MySQL, and deterministic resume skill matching.",
                technologies: ["Next.js", "React", "JavaScript", "MySQL", "Prisma", "Tailwind CSS"],
                githubUrl: "https://github.com/aarav-sharma-dev/smart-job-portal",
              },
            ],
          },
        },
      },
    },
    include: { candidateProfile: true },
  });

  const aaravResume = await prisma.resume.create({
    data: {
      candidateId: aaravUser.candidateProfile.id,
      title: "Aarav Sharma — Full Stack Resume (2026)",
      originalFilename: "Aarav_Sharma_FullStack_Resume.pdf",
      storageKey: aaravKey,
      storageProvider: "local",
      fileType: "PDF",
      mimeType: "application/pdf",
      fileSize: aaravPdf.length,
      extractedText: aaravText,
      extractedSkills: aaravExtractedSkills,
      processingStatus: "COMPLETED",
      version: 1,
      isPrimary: true,
      analyzedAt: new Date(),
    },
  });

  // Candidate 2: Priya Nair (DevOps / Cloud & QA)
  const priyaResumeLines = [
    "PRIYA NAIR - Cloud & DevOps Engineer",
    "Location: Hyderabad, India",
    "SKILLS: Docker, Kubernetes, AWS, Linux, CI/CD, GitHub Actions, Terraform, Python, Git, Playwright, Postman.",
    "EXPERIENCE: Associate DevOps Engineer at SkyBridge Tech (Managed Kubernetes clusters and AWS infrastructure).",
  ];
  const priyaPdf = buildSimplePdfBuffer(priyaResumeLines);
  const priyaKey = "seed/priya-nair-resume-v1.pdf";
  await fs.writeFile(path.join(storageDir, "priya-nair-resume-v1.pdf"), priyaPdf);
  const priyaText = priyaResumeLines.join("\n");
  const priyaExtractedSkills = extractSkillsFromText(priyaText);

  const priyaUser = await prisma.user.create({
    data: {
      name: "Priya Nair",
      email: "priya.nair@example.com",
      passwordHash: candidatePasswordHash,
      role: "CANDIDATE",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      candidateProfile: {
        create: {
          headline: "DevOps & Cloud Engineer | Docker, Kubernetes, AWS",
          phone: "+91 98222 55661",
          location: "Hyderabad, India",
          summary:
            "Cloud infrastructure engineer with hands-on experience in Docker, Kubernetes, AWS, Linux automation, and CI/CD pipelines.",
          linkedinUrl: "https://linkedin.com/in/priya-nair-cloud",
          githubUrl: "https://github.com/priya-nair-cloud",
          preferredEmploymentType: "FULL_TIME",
          preferredWorkMode: "HYBRID",
          preferredLocations: ["Hyderabad", "Remote"],
          desiredRole: "Cloud & DevOps Engineer",
          expectedSalary: "12 – 16 LPA",
          availability: "30 days",
          profileCompletion: 95,
          skills: {
            create: ["Docker", "Kubernetes", "AWS", "Linux", "CI/CD", "Terraform", "Python", "Git"].map((s) => ({
              name: s,
              normalizedName: normalizeSkill(s),
            })),
          },
          educations: {
            create: [
              {
                institution: "Osmania University",
                degree: "B.Sc. Computer Science",
                fieldOfStudy: "Computer Science",
                startDate: "2020",
                endDate: "2023",
              },
            ],
          },
          experiences: {
            create: [
              {
                company: "SkyBridge Tech",
                role: "Associate DevOps Engineer",
                employmentType: "FULL_TIME",
                startDate: "2023-08",
                isCurrent: true,
                description: "Maintained CI/CD pipelines, Docker containers, and AWS EKS workloads.",
              },
            ],
          },
        },
      },
    },
    include: { candidateProfile: true },
  });

  const priyaResume = await prisma.resume.create({
    data: {
      candidateId: priyaUser.candidateProfile.id,
      title: "Priya Nair — Cloud & DevOps CV",
      originalFilename: "Priya_Nair_DevOps_CV.pdf",
      storageKey: priyaKey,
      storageProvider: "local",
      fileType: "PDF",
      mimeType: "application/pdf",
      fileSize: priyaPdf.length,
      extractedText: priyaText,
      extractedSkills: priyaExtractedSkills,
      processingStatus: "COMPLETED",
      version: 1,
      isPrimary: true,
      analyzedAt: new Date(),
    },
  });

  // Candidate 3: Vikram Joshi (Backend / Python)
  const vikramUser = await prisma.user.create({
    data: {
      name: "Vikram Joshi",
      email: "vikram.joshi@example.com",
      passwordHash: candidatePasswordHash,
      role: "CANDIDATE",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      candidateProfile: {
        create: {
          headline: "Backend & Data Developer | Python, PostgreSQL, Node.js",
          location: "Pune, India",
          summary: "Backend developer focusing on SQL databases, Python APIs, and clean data workflows.",
          preferredEmploymentType: "FULL_TIME",
          preferredWorkMode: "ONSITE",
          desiredRole: "Backend Developer",
          availability: "15 days",
          profileCompletion: 70,
          skills: {
            create: ["Python", "SQL", "PostgreSQL", "MySQL", "Node.js", "Git"].map((s) => ({
              name: s,
              normalizedName: normalizeSkill(s),
            })),
          },
        },
      },
    },
    include: { candidateProfile: true },
  });

  // 5. Applications + Match Snapshots + Status History + Notifications
  async function seedApplication({ candidateProfileId, job, resume, status, coverLetter, recruiterNotes, changedByUserId }) {
    const reqSkills = job.skills.filter((s) => s.isRequired).map((s) => s.name);
    const prefSkills = job.skills.filter((s) => !s.isRequired).map((s) => s.name);
    const match = calculateSkillMatch({
      resumeSkills: resume.extractedSkills || [],
      requiredSkills: reqSkills,
      preferredSkills: prefSkills,
    });

    await prisma.resumeJobMatch.create({
      data: {
        resumeId: resume.id,
        jobId: job.id,
        matchPercentage: match.matchPercentage ?? 0,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        totalRequired: match.totalRequired,
        matchedCount: match.matchedCount,
        missingCount: match.missingCount,
        jobSkillsVersion: job.skillsUpdatedAt,
        resumeAnalyzedAt: resume.analyzedAt,
      },
    });

    const historyEntries = [{ previousStatus: null, newStatus: "APPLIED", changedById: changedByUserId, note: "Application submitted by candidate." }];
    if (status !== "APPLIED") {
      historyEntries.push({
        previousStatus: "APPLIED",
        newStatus: status,
        changedById: changedByUserId,
        note: `Application moved to ${status.replace(/_/g, " ")}.`,
      });
    }

    return prisma.application.create({
      data: {
        candidateId: candidateProfileId,
        jobId: job.id,
        resumeId: resume.id,
        coverLetter,
        status,
        recruiterNotes,
        matchScore: match.matchPercentage,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        matchCalculatedAt: new Date(),
        statusHistory: { create: historyEntries },
      },
    });
  }

  const fullStackJob = createdJobs[0];
  const frontendJob = createdJobs[1];
  const backendJob = createdJobs[2];
  const devopsJob = createdJobs[3];

  const app1 = await seedApplication({
    candidateProfileId: aaravUser.candidateProfile.id,
    job: fullStackJob,
    resume: aaravResume,
    status: "SHORTLISTED",
    coverLetter:
      "I have hands-on experience building full-stack applications with Next.js, React, Node.js, and MySQL with Prisma ORM.",
    recruiterNotes: "Strong 100% required skill match and relevant BCA capstone project.",
    changedByUserId: recruiter1User.id,
  });

  await seedApplication({
    candidateProfileId: aaravUser.candidateProfile.id,
    job: frontendJob,
    resume: aaravResume,
    status: "UNDER_REVIEW",
    coverLetter: "Excited to contribute to TechNova's React component library and design system.",
    recruiterNotes: "Good React & Tailwind CSS portfolio.",
    changedByUserId: recruiter1User.id,
  });

  await seedApplication({
    candidateProfileId: aaravUser.candidateProfile.id,
    job: backendJob,
    resume: aaravResume,
    status: "APPLIED",
    coverLetter: "Looking forward to bringing my Node.js and MySQL skills to FinEdge Labs.",
    recruiterNotes: null,
    changedByUserId: aaravUser.id,
  });

  await seedApplication({
    candidateProfileId: priyaUser.candidateProfile.id,
    job: devopsJob,
    resume: priyaResume,
    status: "INTERVIEW",
    coverLetter: "3+ years managing Docker, Kubernetes, AWS, and automated CI/CD pipelines.",
    recruiterNotes: "Technical interview scheduled for Friday.",
    changedByUserId: recruiter2User.id,
  });

  // 6. Saved Jobs
  await prisma.savedJob.createMany({
    data: [
      { candidateId: aaravUser.candidateProfile.id, jobId: createdJobs[4].id },
      { candidateId: priyaUser.candidateProfile.id, jobId: createdJobs[6].id },
      { candidateId: vikramUser.candidateProfile.id, jobId: backendJob.id },
    ],
  });

  // 7. Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: aaravUser.id,
        title: "Application Shortlisted",
        message: `Your application for "${fullStackJob.title}" at TechNova Solutions has been shortlisted.`,
        type: "APPLICATION_STATUS",
        entityType: "Application",
        entityId: app1.id,
        actionUrl: `/candidate/applications/${app1.id}`,
      },
      {
        userId: recruiter1User.id,
        title: "New Application Received",
        message: `Aarav Sharma applied for "${fullStackJob.title}".`,
        type: "NEW_APPLICANT",
        entityType: "Application",
        entityId: app1.id,
        actionUrl: `/recruiter/applications/${app1.id}`,
      },
      {
        userId: priyaUser.id,
        title: "Interview Stage Reached",
        message: `Your application for "${devopsJob.title}" moved to Interview.`,
        type: "APPLICATION_STATUS",
        entityType: "Job",
        entityId: devopsJob.id,
        actionUrl: `/candidate/applications`,
      },
    ],
  });

  // 8. Admin Audit Log
  await prisma.adminActionLog.create({
    data: {
      adminId: admin.id,
      action: "PLATFORM_SEEDED",
      targetType: "System",
      targetId: "seed-v1",
      details: { companies: 3, jobs: createdJobs.length, candidates: 3, recruiters: 3 },
    },
  });

  console.log("Seed complete!");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
