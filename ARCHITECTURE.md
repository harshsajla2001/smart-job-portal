# ARCHITECTURE.md — System Architecture & Technical Design

## 1. System Overview

**Smart Job Portal with Resume Analysis and Candidate Matching** is a full-stack web application built with **Next.js (App Router, JavaScript)**, **Tailwind CSS**, **Prisma ORM**, and **MySQL**. It unifies job discovery, candidate profile & resume management, deterministic skill-based resume matching, recruiter pipeline workflows, and administrative moderation.

### System Architecture Diagram

```mermaid
flowchart LR
    Browser["Browser (Candidate / Recruiter / Admin)"] --> NextUI["Next.js App Router UI (RSC + Client Components)"]
    NextUI --> RouteHandlers["Next.js Route Handlers (/api/*)"]
    RouteHandlers --> Validation["Zod Validation & Rate Limiter"]
    Validation --> AuthRBAC["Session Auth & RBAC Guards"]
    AuthRBAC --> Services["Service Layer (Jobs, Applications, Notifications, Admin)"]
    Services --> Prisma["Prisma ORM"]
    Prisma --> MySQL["MySQL Database"]

    RouteHandlers --> ResumeService["Resume Parsing Service (pdf-parse / mammoth)"]
    ResumeService --> Storage["Storage Adapter (Local Disk / Cloud Blob)"]
    ResumeService --> Matching["Deterministic Rule-Based Matching Engine"]
    Matching --> Prisma
```

---

## 2. Database Architecture (ER Diagram)

```mermaid
erDiagram
    User ||--o| CandidateProfile : has
    User ||--o| RecruiterProfile : has
    User ||--o{ Notification : receives
    User ||--o{ AdminActionLog : performs

    Company ||--o{ RecruiterProfile : employs
    Company ||--o{ Job : offers
    RecruiterProfile ||--o{ Job : posts

    CandidateProfile ||--o{ CandidateSkill : lists
    CandidateProfile ||--o{ CandidateEducation : has
    CandidateProfile ||--o{ CandidateExperience : has
    CandidateProfile ||--o{ CandidateProject : builds
    CandidateProfile ||--o{ Resume : uploads
    CandidateProfile ||--o{ Application : submits
    CandidateProfile ||--o{ SavedJob : bookmarks

    Job ||--o{ JobSkill : requires
    Job ||--o{ Application : receives
    Job ||--o{ SavedJob : saved_in
    Job ||--o{ ResumeJobMatch : evaluated_against

    Resume ||--o{ Application : attached_to
    Resume ||--o{ ResumeJobMatch : evaluated_for
    Application ||--o{ ApplicationStatusHistory : tracks
```

### Key Relational Guarantees
- **Unique Email**: `User.email` is unique across the platform.
- **Duplicate Application Prevention**: `Application` enforces `@@unique([candidateId, jobId])` at the MySQL level.
- **Duplicate Bookmark Prevention**: `SavedJob` enforces `@@unique([candidateId, jobId])`.
- **Match Reproducibility & Staleness**: `ResumeJobMatch` stores `jobSkillsVersion` and `resumeAnalyzedAt` so stale scores are automatically recalculated when skills or resumes change.

---

## 3. Application Workflow Diagram

```mermaid
flowchart LR
    Candidate["Candidate Selects Job & Resume"] --> Validate["Server Checks Auth, Role, Open Job & No Duplicate"]
    Validate --> Tx["DB Transaction: Create Application + Initial History + Notifications"]
    Tx --> Recruiter["Recruiter Views Applicant & Match Breakdown"]
    Recruiter --> UpdateStatus["Recruiter Updates Status & Private Notes"]
    UpdateStatus --> History["Append ApplicationStatusHistory"]
    History --> Notify["Notify Candidate In-App"]
```

---

## 4. Resume Parsing & Strictly Rule-Based Matching Workflow

> **Important Rule**: No LLMs, AI APIs, embeddings, or ML classifiers are used. Matching is 100% deterministic, transparent, and independent of protected personal attributes.

```mermaid
flowchart LR
    Upload["Resume Upload (PDF / DOCX)"] --> ValidateFile["Validate Extension, MIME, Magic Bytes & Size"]
    ValidateFile --> Store["Save via Storage Adapter (Safe Generated Key)"]
    Store --> Extract["Extract Raw Text (pdf-parse / mammoth)"]
    Extract --> Normalize["Tokenize & Normalize via Skill Dictionary"]
    Normalize --> SaveResume["Persist Extracted Text, Skills & Processing Status"]
    SaveResume --> Compare["Compare Resume Skills vs Job Required Skills"]
    Compare --> Formula["Score = (Matched Required / Total Required) * 100"]
    Formula --> Output["Return Match %, Matched Skills & Missing Skills"]
```

### Skill Normalization & Boundary Matching
- `src/services/matching/skill-dictionary.js` defines canonical skills (Frontend, Backend, Databases, DevOps/Cloud, Testing, Core CS) and alias mappings (e.g., `React.js`/`ReactJS` → `React`, `JS` → `JavaScript`, `NodeJS` → `Node.js`, `PostgreSQL`/`Postgres` → `PostgreSQL`, `RESTful API` → `REST API`).
- Boundary-safe matching prevents short tokens like `C`, `R`, `Go`, `SQL`, or `AI` from matching inside unrelated words (e.g. `Java` inside `JavaScript`, `C` inside `React`, `Go` inside `MongoDB`).

---

## 5. Authentication & Role-Based Access Control (RBAC)

- **Password Hashing**: `bcryptjs` (cost factor 12).
- **Session Tokens**: Signed HS256 JWT stored in an `httpOnly`, `sameSite=lax` (secure in production) cookie (`smarthire_session`).
- **Server-Side Enforcement**:
  - `getSessionUser()` reads the cookie, verifies the signature, and checks the live `User` row in MySQL (`accountStatus === "ACTIVE"`).
  - `requireRole(roles)` enforces role permissions on every protected route and Server Component.
  - Ownership checks verify `candidateProfile.userId === user.id`, `job.recruiter.userId === user.id`, etc.
- **Privacy Boundaries**:
  - `Application.recruiterNotes` is stripped from candidate responses.
  - Private resumes are never placed in `public/`; downloads stream only through `/api/resumes/[id]/download` after ownership or job-application authorization.

---

## 6. File Storage Architecture

`src/services/storage/index.js` implements a clean adapter interface (`saveFile`, `readFile`, `deleteFile`):
- **Development (`STORAGE_PROVIDER="local"`)**: Writes files to `LOCAL_STORAGE_DIR` (`./storage/resumes`) using `crypto.randomUUID()` keys (never trusting user filenames on disk).
- **Production (`STORAGE_PROVIDER="vercel-blob"` or `"s3"`)**: Designed with a drop-in adapter contract so serverless deployments (e.g. Vercel) can route file storage to Vercel Blob or S3 without changing resume parsing or database logic.

---

## 7. API Organization

| Group | Prefix | Access |
| :--- | :--- | :--- |
| Health | `/api/health` | Public |
| Auth | `/api/auth/*` | Public / Authenticated |
| Jobs & Companies | `/api/jobs/*`, `/api/companies/*` | Public read / Recruiter write |
| Candidate | `/api/candidate/*`, `/api/saved-jobs/*` | `CANDIDATE` |
| Resumes | `/api/resumes/*` | `CANDIDATE` (download also `RECRUITER` for applicants / `ADMIN`) |
| Matching | `/api/matching/*` | `CANDIDATE`, `RECRUITER` |
| Applications | `/api/applications/*` | `CANDIDATE` (apply/withdraw/own), `RECRUITER` (review/status for own jobs) |
| Recruiter | `/api/recruiter/*` | `RECRUITER` |
| Notifications | `/api/notifications/*` | Authenticated |
| Admin | `/api/admin/*` | `ADMIN` |
