# JobFinding — Full-Stack Job Board Platform

A production-ready, full-stack job board application built with React, Node.js, Express, and Supabase. Features a complete job seeker experience, a secure admin panel, AI-powered cover letter generation, resume management, and real-time application tracking — all hosted for free.

---

## Tech Stack

**Frontend**

- React 18 + Vite
- Framer Motion (animations + splash screen)
- Lucide React (icons)
- Recharts (admin analytics)
- React Router v6

**Backend**

- Node.js + Express (ES modules)
- Supabase JS client (service role)
- express-rate-limit (login protection)

**Database & Auth**

- Supabase (PostgreSQL)
- Supabase Auth (email/password)
- Supabase Storage (PDF resume uploads)
- Full-text search via PostgreSQL tsvector

**AI**

- Google Gemini API (gemini-3.1-flash)
- 3 AI uses per user per 24 hours, tracked in database

**Deployment**

- Frontend: Vercel
- Backend: Render
- Database: Supabase (always-on free tier)

---

## Features

### Job Seekers

- Browse, search, and filter job listings by title, location, and employment type
- Bookmark jobs to a personal saved list
- Upload a PDF resume once — automatically reused on all future applications
- Apply to jobs with a custom cover letter
- Generate a professional cover letter instantly using Gemini AI (3/day)
- Track every application status in real time on a personal dashboard
- See status changes (Pending / Reviewed / Accepted / Rejected) without refreshing

### Employers

- Contact the admin to post a role
- All listings are manually reviewed before going live

### Admin Panel (secure, role-based)

- Post, edit, and delete job listings
- View all applications with applicant details and resume links
- Accept, reject, or mark applications as reviewed
- Leave internal admin notes on applications
- Manage registered users via the profiles table
- Analytics dashboard: application volume, status breakdown, top jobs by applicants (Recharts)

### Security

- JWT-based auth via Supabase — every protected route verified server-side
- Admin access requires matching email + secret header checked against database is_admin flag
- Admin secret stored in React ref (never localStorage), sent as x-admin-secret header
- Rate limiting on admin check endpoint (10 attempts / 15 min per IP)
- Service role key only on backend, never exposed to browser

---

## Project Structure

```
project/
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, Footer, JobCard, SearchBar, SkeletonCard, SplashScreen
│   │   ├── pages/          # Home, Jobs, JobDetails, Apply, Login, Register, Dashboard, Profile, Admin, ForEmployers, About, Success
│   │   ├── AuthContext.jsx # Auth state, isAdmin, getAuthHeaders, adminSecretRef
│   │   ├── ThemeContext.jsx
│   │   ├── supabaseClient.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── vercel.json         # Rewrites /api/* to Render backend
│   └── vite.config.js      # Local proxy for /api/*
└── backend/
    ├── middleware/
    │   ├── requireAuth.js       # Validates Supabase JWT
    │   ├── requireAdmin.js      # Checks is_admin + x-admin-secret header
    │   └── loginRateLimit.js    # Rate limiter
    ├── server.js
    └── supabase.js
```

---

## Database Schema

| Table         | Purpose                                                           |
| ------------- | ----------------------------------------------------------------- |
| jobs          | Job listings with full-text search vector                         |
| applications  | Submitted applications with status tracking                       |
| profiles      | User records, is_admin flag, auto-created on register via trigger |
| user_profiles | Resume metadata (path, name, size)                                |
| bookmarks     | Saved jobs per user                                               |
| ai_usage      | Tracks Gemini API usage per user per day                          |

---

## Getting Started Locally

### Prerequisites

- Node.js 18+
- A Supabase project with the schema above
- Google Gemini API key (free at aistudio.google.com)

### Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE=your_service_role_key
ADMIN_EMAIL=youremail@example.com
ADMIN_SECRET=your_long_random_secret
GEMINI_API_KEY=your_gemini_key
PORT=5000
```

```bash
node server.js
```

### Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

```bash
npm run dev
```

App runs at http://localhost:5173 — API calls proxied to http://localhost:5000.

---

## Deployment

| Service  | Platform | Config                                                                         |
| -------- | -------- | ------------------------------------------------------------------------------ |
| Frontend | Vercel   | Root dir: frontend, add VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY             |
| Backend  | Render   | Root dir: backend, start: node server.js, add all backend env vars, PORT=10000 |
| Database | Supabase | Already hosted                                                                 |

The `frontend/vercel.json` rewrite rule forwards all `/api/*` traffic to the Render backend. No code changes needed between local and production.

---

## API Routes

| Method | Route                        | Auth   | Description                               |
| ------ | ---------------------------- | ------ | ----------------------------------------- |
| GET    | /api/jobs                    | Public | List jobs with search, filter, pagination |
| GET    | /api/jobs/:id                | Public | Single job details                        |
| POST   | /api/jobs                    | Admin  | Create job listing                        |
| PUT    | /api/jobs/:id                | Admin  | Update job listing                        |
| DELETE | /api/jobs/:id                | Admin  | Delete job listing                        |
| POST   | /api/apply                   | User   | Submit application                        |
| GET    | /api/applications/mine       | User   | Current user's applications               |
| GET    | /api/applications            | Admin  | All applications                          |
| PUT    | /api/applications/:id/status | Admin  | Update application status                 |
| DELETE | /api/applications/:id        | Admin  | Delete application                        |
| PUT    | /api/applications/:id/hide   | User   | Hide from own dashboard                   |
| POST   | /api/admin/check             | User   | Verify admin credentials                  |
| GET    | /api/admin/users             | Admin  | List all registered users                 |
| GET    | /api/admin/analytics         | Admin  | Application analytics data                |
| POST   | /api/ai/cover-letter         | User   | Generate cover letter via Gemini          |

---

## Environment Variables Reference

**Backend (Render)**
| Variable | Description |
|---|---|
| SUPABASE_URL | Supabase project URL |
| SUPABASE_SERVICE_ROLE | Supabase service role secret key |
| ADMIN_EMAIL | Email address of the admin account |
| ADMIN_SECRET | Secret string required for admin login |
| GEMINI_API_KEY | Google Gemini API key |
| PORT | 10000 (Render) or 5000 (local) |

**Frontend (Vercel)**
| Variable | Description |
|---|---|
| VITE_SUPABASE_URL | Supabase project URL |
| VITE_SUPABASE_ANON_KEY | Supabase anon public key |

---

## Author

Built by Junaid
GitHub: https://github.com/junaid-2005
