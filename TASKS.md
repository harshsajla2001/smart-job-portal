# TASKS.md — Implementation Checklist

Legend:
- `[x]` Complete and verified
- `[~]` In progress
- `[ ]` Pending

---

## Phase 1 — Foundation
- [x] Inspect workspace and `docs/PROJECT_SYNOPSIS.pdf`
- [x] Establish documentation & handoff files (`AGENTS.md`, `PROJECT_STATE.md`, `ARCHITECTURE.md`, `DEVELOPMENT.md`, `TASKS.md`, `README.md`)
- [x] Initialize Next.js App Router (JavaScript only, no TypeScript)
- [x] Configure Tailwind CSS and design tokens
- [x] Configure ESLint and Vitest testing setup
- [x] Configure `.gitignore` and `.env.example`
- [x] Design Prisma MySQL schema (`prisma/schema.prisma`) and validate it (`npx prisma validate`)
- [x] Generate Prisma client and initial SQL migration (`prisma/migrations/20261202000000_init/migration.sql`)
- [x] Apply migration & seed against a live MySQL instance (`smarthire-mysql` Docker container via `docker-compose.yml`)

## Phase 2 — Design System & Public Website
- [x] Define CSS variables / light & dark theme tokens and typography
- [x] Build core UI component library (`Button`, `Input`, `Select`, `Textarea`, `Badge`, `Card`, `Dialog`, `ConfirmDialog`, `Toast`, `Skeleton`, `EmptyState`, `Pagination`, `StatCard`, `StatusBadge`, `SkillBadge`, `ThemeToggle`)
- [x] Build public `Navbar`, `Footer`, and responsive mobile navigation
- [x] Build Landing Page (`/`) with functional job search hero, featured jobs, categories, top companies, deterministic resume matching explainer, CTAs
- [x] Build Public Job Search (`/jobs`) with database-backed filters, sorting, pagination, URL params
- [x] Build Public Job Detail (`/jobs/[slug]`) with save, apply, match check, share
- [x] Build Company Listings (`/companies`) and Company Detail (`/companies/[slug]`)
- [x] Build About (`/about`), Privacy (`/privacy`), Terms (`/terms`), and Custom 404 (`not-found.js`)

## Phase 3 — Authentication & Security
- [x] Implement password hashing (`bcryptjs`) and HTTP-only signed session cookies (`jose`)
- [x] Implement rate limiting & input validation (Zod)
- [x] Build Candidate Registration (`/register/candidate`, `/api/auth/register/candidate`)
- [x] Build Recruiter Registration (`/register/recruiter`, `/api/auth/register/recruiter`)
- [x] Build Role Selection Hub (`/register`)
- [x] Build Login (`/login`, `/api/auth/login`) with remember-me, visibility toggle, role redirect
- [x] Build Logout (`/api/auth/logout`)
- [x] Build Forgot Password & Reset Password (`/forgot-password`, `/reset-password`, API routes)
- [x] Build Email Verification architecture (`/verify-email`, dev preview mode)
- [x] Implement server-side RBAC helpers & ownership guards (`src/lib/permissions.js`)

## Phase 4 — Candidate Module
- [x] Candidate Dashboard layout, sidebar, and overview (`/candidate/dashboard`)
- [x] Candidate Profile management (`/candidate/profile`) — personal, professional, education, experience, projects, links, preferences, profile completion %
- [x] Resume Management (`/candidate/resumes`) — upload multiple versions, preview text, download, set primary, delete, replace, view extracted skills
- [x] Candidate Job Search (`/candidate/jobs`) & Job Detail matching integration
- [x] Saved Jobs (`/candidate/saved-jobs`) — save, remove, apply
- [x] Job Application Workflow (`/api/applications`) with duplicate prevention, transaction, history, notifications
- [x] Candidate Application Tracking (`/candidate/applications`, `/candidate/applications/[id]`) with timeline & withdraw option
- [x] Candidate Settings (`/candidate/settings`)

## Phase 5 — Recruiter Module
- [x] Recruiter Dashboard layout, sidebar, and analytics overview (`/recruiter/dashboard`)
- [x] Company Profile management (`/recruiter/company`)
- [x] Job Creation, Drafts, Publishing, Editing, Closing, Reopening, Deleting drafts (`/recruiter/jobs`, `/recruiter/jobs/new`, `/recruiter/jobs/[id]`, `/recruiter/jobs/[id]/edit`)
- [x] Applicant Management (`/recruiter/jobs/[id]/applicants`) — search, filter by status, pipeline columns view
- [x] Candidate Review Interface (`/recruiter/applications/[id]`) — profile, resume download, match breakdown, status controls, private recruiter notes, timeline
- [x] Recruiter Settings (`/recruiter/settings`)

## Phase 6 — Resume Parsing & Strictly Rule-Based Matching
- [x] Local + extensible cloud storage service (`src/services/storage/`)
- [x] Strict file validation (MIME type, extension, magic header, size limit)
- [x] Server-side PDF text extraction (`pdf-parse`) and DOCX text extraction (`mammoth`)
- [x] Centralized skill dictionary & alias normalization (`src/services/matching/skill-dictionary.js`)
- [x] Deterministic skill extraction from resume text (`src/services/matching/skill-extractor.js`)
- [x] Deterministic matching calculator (`(Matched Required Skills / Total Required Skills) * 100`)
- [x] Match history persistence & staleness detection (`ResumeJobMatch`)
- [x] Candidate & Recruiter matching UI components (`MatchScoreCard`)

## Phase 7 — Administrator Module
- [x] Admin Dashboard layout & platform analytics (`/admin/dashboard`)
- [x] User Management (`/admin/users`, `/admin/users/[id]`) — search, filter by role/status, suspend, reactivate
- [x] Recruiter & Company Monitoring (`/admin/companies`)
- [x] Job Moderation (`/admin/jobs`, `/admin/jobs/[id]`) — review, close inappropriate jobs, reopen, delete
- [x] Application Monitoring (`/admin/applications`)
- [x] Admin Audit Trail (`/admin/audit-logs`)
- [x] Admin Settings (`/admin/settings`)

## Phase 8 — Notifications & Refinement
- [x] In-app notification service (`src/services/notifications/`)
- [x] Notification API (`/api/notifications`, mark read, mark all read)
- [x] Header Notification Dropdown + dedicated pages (`/candidate/notifications`, `/recruiter/notifications`)
- [x] Development-friendly email notification architecture (`src/lib/email.js`)

## Phase 9 — Testing & Security Verification
- [x] Unit tests: skill normalization, extraction, matching formula, validation, permissions, status transitions
- [x] API & parser tests: resume validation/extraction, route handler RBAC, duplicate rejection, candidate privacy
- [x] ESLint check (`npm run lint`)
- [x] Production build verification (`npm run build`)
- [x] Live integration verification against running MySQL database (`smarthire-mysql` Docker container + Next.js production server)

## Phase 10 — Documentation & Deployment
- [x] Complete `ARCHITECTURE.md` with Mermaid diagrams & API overview
- [x] Complete `DEVELOPMENT.md` beginner setup guide
- [x] Complete `README.md` with overview and Quick Start
- [x] Create Postman collection (`docs/Smart_Job_Portal.postman_collection.json`)
- [x] Finalize `PROJECT_STATE.md` and `TASKS.md`
