# AGENTS.md — AI Coding Agent Instructions

This file is the permanent instruction manual for every AI coding agent working on **Smart Job Portal with Resume Analysis and Candidate Matching**.

---

## 1. Mandatory Startup Routine

Before reading source code or making changes, ALWAYS read in this order:

1. `AGENTS.md` (this file)
2. `PROJECT_STATE.md` (current status, checkpoint, blockers, and next concrete task)
3. `TASKS.md` (phase-by-phase completion checklist)
4. `ARCHITECTURE.md` (if your task touches schema, auth, APIs, storage, or matching)
5. `DEVELOPMENT.md` (if your task touches setup, env vars, database, or commands)

Do NOT re-read the entire codebase unnecessarily. Inspect only the files relevant to your current task.

---

## 2. Project Purpose

A full-stack BCA academic project connecting **Job Seekers (Candidates)**, **Recruiters**, and **Administrators** on a unified platform featuring:
- Role-based dashboards (Candidate, Recruiter, Admin)
- Job posting, search, filtering, and saving
- Multi-version resume upload (PDF/DOCX) and server-side text extraction
- Strictly **deterministic, rule-based** skill normalization and keyword matching (`(Matched Required Skills / Total Required Skills) * 100`) — **NO AI/LLMs/ML/embeddings**
- Application pipeline tracking with status history and notifications

---

## 3. Non-Negotiable Technology Stack

- **Framework**: Next.js (App Router)
- **Language**: **JavaScript ONLY** (`.js` / `.jsx`). **DO NOT convert to TypeScript** or add `.ts`/`.tsx` files.
- **Styling**: Tailwind CSS + reusable UI components (shadcn/ui patterns in JS, Lucide icons, CSS variables/design tokens)
- **Database**: MySQL + Prisma ORM
- **Auth**: Email + password (`bcryptjs` hashing), signed HTTP-only session cookies (`jose` JWT or DB-backed session), server-side RBAC
- **Validation**: `zod` on all API inputs and form payloads
- **Testing**: Vitest (unit + API/service tests)

Do NOT replace the stack with TypeScript, MongoDB, Firebase, Supabase, or an external Express server.

---

## 4. Folder Structure

- `src/app/` — Next.js App Router pages and API route handlers
  - `(public)/` — Public marketing, job search, companies, about, legal pages
  - `(auth)/` — Login, candidate/recruiter registration, forgot/reset password, verify email
  - `candidate/` — Protected candidate dashboard and workflows
  - `recruiter/` — Protected recruiter dashboard, company, jobs, and applicant review
  - `admin/` — Protected admin dashboard, user management, job moderation, audit logs
  - `api/` — Next.js Route Handlers (`auth/`, `candidate/`, `recruiter/`, `jobs/`, `companies/`, `resumes/`, `applications/`, `notifications/`, `admin/`, `health/`)
- `src/components/` — Reusable UI and feature components (`ui/`, `layout/`, `jobs/`, `candidates/`, `recruiter/`, `applications/`, `resumes/`, `admin/`)
- `src/lib/` — Shared utilities (`db.js`, `auth.js`, `permissions.js`, `validations/`, `utils.js`, `rate-limit.js`, `email.js`)
- `src/services/` — Business logic layer (`auth/`, `jobs/`, `applications/`, `resumes/`, `matching/`, `notifications/`, `storage/`)
- `prisma/` — `schema.prisma`, `migrations/`, `seed.js`
- `storage/` — Local development upload directory for resumes (ignored by Git)
- `tests/` — Unit, integration, and API tests
- `docs/` — Project synopsis (`PROJECT_SYNOPSIS.pdf`) and Postman collection

---

## 5. Architectural & Coding Rules

1. **JavaScript Only**: Write clean ES modules (`.js` / `.jsx`). Never create `.ts` / `.tsx` files or `tsconfig.json`.
2. **Layered Backend**: Keep Route Handlers thin. Put validation in `src/lib/validations/`, auth/ownership checks in `src/lib/permissions.js` & `src/lib/auth.js`, and business logic in `src/services/`.
3. **Server-Side Security**: Every protected API route MUST verify:
   - Authentication (valid active session, user not suspended)
   - Role (`CANDIDATE`, `RECRUITER`, `ADMIN`)
   - Resource ownership (e.g., recruiter owns the job, candidate owns the resume/application)
   - Input validation via Zod
4. **Database Rules**:
   - NEVER make destructive schema changes without inspecting `prisma/schema.prisma` and migration history.
   - Use `prisma.$transaction()` for multi-step writes (e.g., registration + profile creation, application submission + history + notification, status update + history + notification).
   - Never expose `passwordHash`, reset tokens, or `recruiterNotes` to unauthorized users.
5. **Resume Analysis Rules**:
   - Strictly rule-based, deterministic keyword matching against `src/services/matching/skill-dictionary.js`.
   - Never use LLMs, ML, or protected demographic attributes in match scoring.
   - Match score is informational only and must never auto-reject or auto-select candidates.
6. **File Storage Rules**:
   - Access resumes ONLY through authenticated, authorized API endpoints (`/api/resumes/[id]/download`).
   - Never store uploads inside `public/`.
   - Validate MIME type, extension, magic bytes/content, and size limit.
7. **Do Not Recreate Existing Modules**: Always check `PROJECT_STATE.md` and `src/` before creating new helpers or components.

---

## 6. Commands Reference

- `npm run dev` — Start development server
- `npm run build` — Production build check
- `npm run lint` — ESLint check
- `npm test` — Run test suite
- `npx prisma generate` — Regenerate Prisma client after schema changes
- `npx prisma migrate dev` — Create/apply local MySQL migration
- `npx prisma db seed` — Seed demo data

---

## 7. Handoff Rules (Mandatory Before Stopping)

Before ending any work session:
1. Run lint, tests, and build checks (where environment allows).
2. Update `TASKS.md` accurately (`[x]` only when actually working and verified).
3. Update `PROJECT_STATE.md` with:
   - Exact completed work and files changed
   - Exact commands run and their results
   - Any blockers or missing environment configuration (e.g., MySQL service status)
   - Specific, actionable next tasks for the next agent
4. Update `ARCHITECTURE.md` / `DEVELOPMENT.md` / `README.md` if schema, APIs, env vars, or setup changed.
