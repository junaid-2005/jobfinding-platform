# JobFinding Platform

A full-stack job board: browse and search jobs, apply with a PDF resume, track applications, and generate an AI cover letter. A secured admin panel manages jobs and applicants.

**Live demo:** https://jobfinding-platform.vercel.app &nbsp;|&nbsp; **API:** https://jobfinding-platform.onrender.com

**Stack:** React 19, Vite, React Router 7, Recharts, Framer Motion (frontend) · Node.js, Express 5 (backend) · Supabase (PostgreSQL, Auth, Storage) · Google Gemini API

## Architecture

```mermaid
flowchart LR
  B[React app on Vercel] -->|/api/* rewrite| A[Express API on Render]
  B -->|login, bookmarks, own resume| S[(Supabase Auth, Postgres, Storage)]
  A -->|service role| S
  A -->|cover letters| G[Gemini API]
```

The browser only reads data it owns. **Every write goes through the API**, which verifies the login token, validates input, and uses the service-role key, which never leaves the server.

## Features

- Server-side pagination, full-text search (Postgres `tsvector` + GIN index), type and location filters
- Apply with a PDF resume: one application per user per job, enforced by a unique database index
- Application tracking: Pending, Reviewed, Accepted, Rejected, with admin feedback visible to the applicant. Admins cannot review their own application, and Accepted/Rejected decisions are final
- AI cover letters: 3 per user per rolling 24 hours, reserved atomically in Postgres
- Bookmarks, saved resume, applicant dashboard
- Admin panel: job CRUD, applicant review with signed resume links, analytics charts

## Security model

| Concern | How it is handled |
| --- | --- |
| Who can write data | Browser roles have **no** INSERT/UPDATE/DELETE on `applications`, `jobs`, `profiles` or `ai_usage`; only the backend writes |
| Applicant tampering | Status, job title and email come from the database and verified token, never the request body |
| Admin access | Needs **both** a signed admin session token (HMAC, bound to the user, expires in 8 h) **and** `is_admin = true` in the database, checked on every request. With no `ADMIN_SECRET` set, admin is disabled (fails closed) |
| Admin session | Server exchanges the secret for a token; the browser stores only the token (sessionStorage), so a refresh keeps the session and the secret is never stored |
| Brute force | Admin attempts limited to 10 / 15 min **per account** (not per IP, so one user cannot lock out another) |
| Resumes | Private bucket, 5 MB PDF only, owner-only read policy; admins open a 60-second signed link generated server-side |
| AI cost abuse | Atomic daily quota; fails closed if the quota check errors; failed AI calls are refunded |
| Input | Zod validation on every route, capped page sizes, LIKE wildcards escaped, prompt inputs stripped of control characters |
| Transport and errors | `helmet`, CORS allow-list, 50 KB JSON limit, production errors never leak database details |

## API

| Method | Route | Access |
| --- | --- | --- |
| GET | `/api/jobs?page=&limit=&search=&type=&location=` | public (limit 1-100) |
| GET | `/api/jobs/:id` | public |
| POST / PUT / DELETE | `/api/jobs`, `/api/jobs/:id` | admin |
| POST | `/api/apply` | logged in |
| GET | `/api/applications/mine` | logged in |
| PUT | `/api/applications/:id/hide` | owner |
| GET | `/api/applications?page=&limit=` | admin |
| PUT / DELETE | `/api/applications/:id/status`, `/api/applications/:id` | admin |
| GET | `/api/applications/:id/resume` | admin (signed link) |
| POST | `/api/ai/cover-letter` | logged in |
| POST | `/api/admin/check` | logged in (returns admin session token) |
| GET | `/api/admin/status`, `/users`, `/analytics` | admin |
| GET | `/health` | public |

Errors are JSON: `{ "error": "message", "code": "duplicate" }` with proper status codes (400, 401, 403, 404, 409, 413, 429, 502, 503).

## Run locally

Node 20+ required.

```bash
# 1. Database: run backend/sql/001_upgrade.sql in the Supabase SQL Editor
# 2. Backend
cd backend
cp .env.example .env     # fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE, ADMIN_SECRET, GEMINI_API_KEY
npm install
npm run dev
# 3. Frontend (new terminal)
cd frontend
cp .env.example .env     # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

After the new backend and frontend are deployed, run `backend/sql/002_private_resumes.sql` to make the resume bucket private.

To make a user an admin, set `profiles.is_admin = true` for them in the Supabase SQL Editor, then log in with the `ADMIN_SECRET`.

## Tests

```bash
cd backend && npm test
```

82 tests covering pagination limits, search and filters, the admin token (tampering, expiry, wrong user), admin access rules, application validation and spoofing, duplicate and simultaneous applications, resume ownership, the AI quota (limit, parallel requests, fail-closed, refunds), per-account rate limiting, CORS and security headers. Tests run against an in-memory Supabase stand-in. The SQL migrations were run against a real PostgreSQL 16 and checked with 20 concurrent connections.

## Known limitations

- Resume storage keeps one file per user (`{user_id}/resume.pdf`), so a new upload replaces the file all of that user's earlier applications point to.
- Admin application and user lists return up to 200 rows per request (paged by the API; the admin UI shows the first page).
- Free-tier hosting: the API sleeps when idle, so the first request can take about a minute.
- Admin accounts are granted by SQL, not through the UI.
