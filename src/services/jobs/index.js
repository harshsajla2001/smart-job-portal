import { prisma } from "@/lib/db.js";
import { normalizeSkill } from "@/services/matching/skill-dictionary.js";
import { slugify } from "@/lib/utils.js";

/**
 * Formats a Prisma job record with clean requiredSkills & preferredSkills arrays.
 */
export function formatJobRecord(job) {
  if (!job) return null;
  const requiredSkills = (job.skills || []).filter((s) => s.isRequired).map((s) => s.name);
  const preferredSkills = (job.skills || []).filter((s) => !s.isRequired).map((s) => s.name);

  return {
    ...job,
    requiredSkills,
    preferredSkills,
    applicationsCount: job._count?.applications ?? 0,
  };
}

/**
 * Database-backed job search with multi-facet filtering, sorting, and pagination.
 */
export async function searchPublishedJobs(params = {}) {
  const {
    q = "",
    location = "",
    category = "",
    workMode = "",
    employmentType = "",
    skill = "",
    expMin = "",
    salaryMin = "",
    postedWithin = "",
    sort = "newest",
    page = 1,
    limit = 9,
  } = params;

  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(30, Math.max(1, Number(limit) || 9));
  const skip = (pageNum - 1) * pageSize;

  const andConditions = [
    { status: "PUBLISHED" },
    {
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
  ];

  if (q && q.trim()) {
    const keyword = q.trim();
    andConditions.push({
      OR: [
        { title: { contains: keyword } },
        { description: { contains: keyword } },
        { company: { name: { contains: keyword } } },
        { skills: { some: { name: { contains: keyword } } } },
      ],
    });
  }

  if (location && location.trim()) {
    andConditions.push({ location: { contains: location.trim() } });
  }

  if (category && category !== "ALL") {
    andConditions.push({ category });
  }

  if (workMode && workMode !== "ALL") {
    andConditions.push({ workMode });
  }

  if (employmentType && employmentType !== "ALL") {
    andConditions.push({ employmentType });
  }

  if (skill && skill.trim()) {
    const normalized = normalizeSkill(skill.trim());
    andConditions.push({
      skills: {
        some: {
          OR: [{ normalizedName: normalized }, { name: { contains: skill.trim() } }],
        },
      },
    });
  }

  if (expMin !== "" && !Number.isNaN(Number(expMin))) {
    andConditions.push({ experienceMin: { lte: Number(expMin) } });
  }

  if (salaryMin !== "" && !Number.isNaN(Number(salaryMin)) && Number(salaryMin) > 0) {
    andConditions.push({
      OR: [{ salaryMax: { gte: Number(salaryMin) } }, { salaryMin: { gte: Number(salaryMin) } }],
    });
  }

  if (postedWithin === "24h") {
    andConditions.push({ publishedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } });
  } else if (postedWithin === "7d") {
    andConditions.push({ publishedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } });
  } else if (postedWithin === "30d") {
    andConditions.push({ publishedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } });
  }

  const where = { AND: andConditions };

  let orderBy = [{ publishedAt: "desc" }, { createdAt: "desc" }];
  if (sort === "salary_desc") {
    orderBy = [{ salaryMax: "desc" }, { publishedAt: "desc" }];
  } else if (sort === "exp_asc") {
    orderBy = [{ experienceMin: "asc" }, { publishedAt: "desc" }];
  }

  const [total, items] = await Promise.all([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      orderBy,
      skip,
      take: pageSize,
      include: {
        company: {
          select: { id: true, name: true, slug: true, logoUrl: true, location: true, industry: true, isVerified: true },
        },
        skills: true,
        _count: { select: { applications: true } },
      },
    }),
  ]);

  return {
    jobs: items.map(formatJobRecord),
    pagination: {
      page: pageNum,
      limit: pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

/**
 * Builds JobSkill create entries deduplicated by normalizedName + isRequired.
 */
export function buildJobSkillCreateInputs(requiredSkills = [], preferredSkills = []) {
  const seenReq = new Set();
  const seenPref = new Set();
  const entries = [];

  for (const raw of requiredSkills) {
    const clean = String(raw).trim();
    if (!clean) continue;
    const norm = normalizeSkill(clean);
    const key = norm.toLowerCase();
    if (!seenReq.has(key)) {
      seenReq.add(key);
      entries.push({ name: norm, normalizedName: norm, isRequired: true });
    }
  }

  for (const raw of preferredSkills) {
    const clean = String(raw).trim();
    if (!clean) continue;
    const norm = normalizeSkill(clean);
    const key = norm.toLowerCase();
    if (!seenReq.has(key) && !seenPref.has(key)) {
      seenPref.add(key);
      entries.push({ name: norm, normalizedName: norm, isRequired: false });
    }
  }

  return entries;
}

export async function createRecruiterJob({ recruiterProfile, payload }) {
  const slug = slugify(`${payload.title}-${recruiterProfile.company?.name || "job"}`, true);
  const skillEntries = buildJobSkillCreateInputs(payload.requiredSkills, payload.preferredSkills);

  const job = await prisma.job.create({
    data: {
      title: payload.title,
      slug,
      companyId: recruiterProfile.companyId,
      recruiterId: recruiterProfile.id,
      description: payload.description,
      responsibilities: payload.responsibilities || null,
      location: payload.location,
      workMode: payload.workMode,
      employmentType: payload.employmentType,
      experienceMin: payload.experienceMin ?? 0,
      experienceMax: payload.experienceMax ?? null,
      salaryMin: payload.salaryMin ?? null,
      salaryMax: payload.salaryMax ?? null,
      salaryCurrency: payload.salaryCurrency || "INR",
      category: payload.category,
      status: payload.status,
      publishedAt: payload.status === "PUBLISHED" ? new Date() : null,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
      skills: { create: skillEntries },
    },
    include: {
      company: true,
      skills: true,
      _count: { select: { applications: true } },
    },
  });

  return formatJobRecord(job);
}

export async function updateRecruiterJob({ existingJob, payload }) {
  const skillEntries = buildJobSkillCreateInputs(payload.requiredSkills, payload.preferredSkills);
  const nextPublishedAt =
    payload.status === "PUBLISHED" && !existingJob.publishedAt
      ? new Date()
      : existingJob.publishedAt;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.jobSkill.deleteMany({ where: { jobId: existingJob.id } });

    return tx.job.update({
      where: { id: existingJob.id },
      data: {
        title: payload.title,
        description: payload.description,
        responsibilities: payload.responsibilities || null,
        location: payload.location,
        workMode: payload.workMode,
        employmentType: payload.employmentType,
        experienceMin: payload.experienceMin ?? 0,
        experienceMax: payload.experienceMax ?? null,
        salaryMin: payload.salaryMin ?? null,
        salaryMax: payload.salaryMax ?? null,
        salaryCurrency: payload.salaryCurrency || "INR",
        category: payload.category,
        status: payload.status,
        publishedAt: nextPublishedAt,
        expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
        skillsUpdatedAt: new Date(),
        skills: { create: skillEntries },
      },
      include: {
        company: true,
        skills: true,
        _count: { select: { applications: true } },
      },
    });
  });

  return formatJobRecord(updated);
}
