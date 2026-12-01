# DEVELOPMENT.md — Developer Setup & Operations Guide

This guide walks a developer (including beginners) through setting up, running, testing, and deploying **Smart Job Portal with Resume Analysis and Candidate Matching**.

---

## 1. Prerequisites

Install the following software:
1. **Node.js** `v20.x` or `v22.x` LTS ([nodejs.org](https://nodejs.org/))
2. **npm** `v10+` (bundled with Node.js)
3. **MySQL Server** `8.0+` (Local MySQL Installer, XAMPP/MariaDB, or Docker Desktop)
4. **Git** ([git-scm.com](https://git-scm.com/))

Verify installations:
```bash
node -v
npm -v
git --version
```

---

## 2. Database Setup (MySQL)

### Option A: Local MySQL Server
Open MySQL CLI or MySQL Workbench and create the database:
```sql
CREATE DATABASE smart_job_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Option B: Docker MySQL (Quick Local Container)
Start the pre-configured MySQL 8.0 container using the included `docker-compose.yml`:
```bash
docker compose up -d --wait
```
(This creates database `smart_job_portal` on `localhost:3306` with user `root` and password `password`.)

---

## 3. Environment Configuration

Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Edit `.env` with your local values:
```env
DATABASE_URL="mysql://root:password@localhost:3306/smart_job_portal"
AUTH_SECRET="replace-with-a-64-char-random-hex-string"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
STORAGE_PROVIDER="local"
LOCAL_STORAGE_DIR="./storage/resumes"
MAX_RESUME_SIZE_MB="5"
```

> **Development Email Mode**: If `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` are omitted, password reset links and email verification links work in **Development Preview Mode** — tokens are logged safely on the server console (only when `NODE_ENV !== "production"`) and surfaced in a clean developer preview banner on the auth page so you can test the complete flow locally without an SMTP server.

---

## 4. Install Dependencies & Initialize Database

```bash
# 1. Install npm packages
npm install

# 2. Generate Prisma Client
npx prisma generate

# 3. Apply database schema migrations
npx prisma migrate dev --name init

# 4. Seed realistic demo data (Admin, Candidates, Recruiters, Companies, Jobs, Applications)
npx prisma db seed
```

---

## 5. Run the Application

```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## 6. Demo Credentials (Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@smarthire.dev` | `Admin@12345` |
| **Candidate (Primary)** | `aarav.sharma@example.com` | `Candidate@123` |
| **Candidate 2** | `priya.nair@example.com` | `Candidate@123` |
| **Recruiter 1 (TechNova)** | `ananya.verma@technova.io` | `Recruiter@123` |
| **Recruiter 2 (CloudPulse)** | `rohan.mehta@cloudpulse.in` | `Recruiter@123` |

---

## 7. Testing & Verification

```bash
# Run unit & API tests (Vitest)
npm test

# Run ESLint
npm run lint

# Verify production build
npm run build
```

---

## 8. Production Deployment (Vercel + Hosted MySQL)

1. **Hosted MySQL**: Provision a managed MySQL 8 database (e.g., Aiven, Railway, AWS RDS, PlanetScale MySQL, or TiDB Cloud).
2. **Cloud File Storage**: Because Vercel serverless functions have an ephemeral filesystem, set `STORAGE_PROVIDER="vercel-blob"` (and `BLOB_READ_WRITE_TOKEN`) or `"s3"` in production environment variables.
3. **Environment Variables on Vercel**:
   - `DATABASE_URL` (production MySQL URL with SSL if required)
   - `AUTH_SECRET` (strong 64-byte secret)
   - `NEXT_PUBLIC_APP_URL` (`https://your-domain.vercel.app`)
   - `STORAGE_PROVIDER` (`vercel-blob` or `s3`)
   - SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`)
4. **Deploy Migrations**:
   ```bash
   npx prisma migrate deploy
   ```

---

## 9. Troubleshooting

- **`P1001: Can't reach database server`**: Confirm MySQL is running on port `3306` and `DATABASE_URL` credentials match.
- **`PrismaClientInitializationError`**: Run `npx prisma generate`.
- **Upload fails on PDF**: Ensure the PDF contains selectable text (scanned image-only PDFs produce `NO_TEXT_FOUND` status).
