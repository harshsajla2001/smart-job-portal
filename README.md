# SmartHire — Smart Job Portal with Resume Analysis & Candidate Matching

A full-stack recruitment SaaS web application built as a **BCA Academic Project** using **Next.js (App Router, JavaScript)**, **Tailwind CSS**, **Prisma ORM**, and **MySQL**.

---

## Key Features

- **Public Job Discovery**: Responsive landing page, database-backed job search with multi-facet filters, job detail pages, and company profiles.
- **Role-Based Dashboards**: Dedicated portals for **Candidates**, **Recruiters**, and **Administrators** with server-side RBAC and resource ownership checks.
- **Candidate Experience**: Multi-section profile builder with completion tracking, multi-version resume manager (PDF/DOCX), saved jobs, one-click apply, and application status timeline.
- **Strictly Rule-Based Resume Analysis & Matching**: Deterministic server-side PDF/DOCX text extraction, normalized skill dictionary, and explainable formula:
  `Match % = (Matched Required Skills / Total Required Skills) × 100`
  Shows matched skills and missing skills with zero AI/ML black-box decisions.
- **Recruiter Pipeline**: Company profile management, job draft/publish/close lifecycle, applicant review drawer, match score insights, private recruiter notes, and pipeline status updates.
- **Administrator Governance**: Platform analytics, user suspension/reactivation, job moderation, and audit logging.
- **Notifications**: In-app unread badge, notification dropdown, and status-change alerts.

---

## Technology Stack

- **Framework**: Next.js 15 (App Router, JavaScript only)
- **Styling**: Tailwind CSS + Lucide Icons + CSS Design Tokens
- **Database**: MySQL + Prisma ORM
- **Authentication**: `bcryptjs` + `jose` HTTP-only signed sessions + Zod validation
- **Resume Parsing**: `pdf-parse` (PDF) + `mammoth` (DOCX)
- **Testing**: Vitest + ESLint

---

## Quick Start

```bash
cp .env.example .env
# Set DATABASE_URL and AUTH_SECRET in .env
npm install
docker compose up -d --wait
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## Documentation Index

- [AGENTS.md](./AGENTS.md) — Rules and workflow for AI coding agents
- [PROJECT_STATE.md](./PROJECT_STATE.md) — Live handoff state, checkpoints, and next tasks
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design, Mermaid diagrams, and API overview
- [DEVELOPMENT.md](./DEVELOPMENT.md) — Step-by-step setup, demo accounts, and Vercel deployment
- [TASKS.md](./TASKS.md) — Phase-by-phase implementation checklist
