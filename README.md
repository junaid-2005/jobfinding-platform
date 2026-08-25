# JobFinding Platform

A production-ready, full-stack job board application built with React, Node.js, Express, and Supabase. Features a complete job seeker experience, a secure role-based admin panel, AI-powered cover letter generation, PDF resume management, and real-time application tracking — fully deployed on Vercel and Render.

Live Demo: https://jobfinding-platform.vercel.app

Backend API: https://jobfinding-platform.onrender.com

GitHub: https://github.com/junaid-2005/jobfinding-platform

---

## Tech Stack

**Frontend**

- React 18 + Vite
- Framer Motion
- Lucide React
- Recharts
- React Router v6
- Plain CSS with custom design system

**Backend**

- Node.js + Express (ES modules)
- Supabase JS client with service role key
- express-rate-limit

**Database and Auth**

- Supabase (PostgreSQL)
- Supabase Auth (email and password)
- Supabase Storage (PDF resume uploads)
- PostgreSQL full-text search via tsvector generated columns

**AI**

- Google Gemini API
- 3 AI-generated cover letters per user per 24 hours
- Usage tracked in dedicated PostgreSQL table

**Deployment**

- Frontend: Vercel
- Backend: Render
- Database: Supabase

---

## Features

### For Job Seekers

- Browse, search, and filter job listings by title, location, and employment type
- Bookmark jobs to a personal saved list
- Upload a PDF resume once and reuse it across all future applications
- Apply to jobs with a written or AI-generated cover letter
- Generate a professional cover letter using Gemini AI in seconds
- Track every application status in real time on a personal dashboard
- Status updates (Pending, Reviewed, Accepted, Rejected) visible immediately

### For Employers

- Contact the admin by email to request a job listing
- All listings are manually reviewed before going live
- No self-serve portal — every posting is verified

### Admin Panel

- Post, edit, and delete job listings
- View all applications with full applicant details and resume links
- Accept, reject, or mark applications as reviewed
- Leave internal notes on any application
- View all registered users
- Analytics dashboard showing application volume, status breakdown, and top jobs by applicants

---

## Security

- JWT-based authentication via Supabase on every protected route
- Triple-layer admin verification: JWT token validation, admin secret header check, and database is_admin flag
- Admin secret stored in React ref only, never in localStorage or sessionStorage
- Rate limiting on admin check endpoint: 10 attempts per 15 minutes per IP
- Supabase service role key used only on the backend, never exposed to the browser
- Application ownership verified server-side before any hide or delete operation

---

## Project Structure

```
project/
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── Hero.jsx
│   │   │   ├── JobCard.jsx
│   │   │   ├── SearchBar.jsx
│   │   │   ├── SkeletonCard.jsx
│   │   │   └── SplashScreen.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Jobs.jsx
│   │   │   ├── JobDetails.jsx
│   │   │   ├── Apply.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Admin.jsx
│   │   │   ├── ForEmployers.jsx
│   │   │   ├── About.jsx
│   │   │   └── Success.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── index.css
│   │   ├── AuthContext.jsx
│   │   ├── ThemeContext.jsx
│   │   └── supabaseClient.js
│   ├── vercel.json
│   └── vite.config.js
└── backend/
    ├── middleware/
    │   ├── requireAuth.js
    │   ├── requireAdmin.js
    │   └── loginRateLimit.js
    ├── server.js
    └── supabase.js
```

---

## Database Schema

| Table         | Purpose                                                                   |
| ------------- | ------------------------------------------------------------------------- |
| jobs          | Job listings with full-text search vector                                 |
| applications  | Submitted applications with status and admin note                         |
| profiles      | User records with is_admin flag, auto-created on registration via trigger |
| user_profiles | Resume metadata per user                                                  |
| bookmarks     | Saved jobs per user                                                       |
| ai_usage      | Gemini API usage tracking per user per day                                |

---

## Local Development

### Prerequisites

- Node.js 18 or higher
- A Supabase project with the schema above
- Google Gemini API key from aistudio.google.com

### Backend Setup

```bash
cd backend
npm install
```

Create backend/.env:

```
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE=your_service_role_secret_key
ADMIN_EMAIL=your_admin_email
ADMIN_SECRET=your_chosen_secret_string
GEMINI_API_KEY=your_gemini_api_key
PORT=5000
```

```bash
node server.js
```

### Frontend Setup

```bash
cd frontend
npm install
```

Create frontend/.env:

```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

```bash
npm run dev
```

Frontend runs at http://localhost:5173. API calls are proxied to http://localhost:5000 via the Vite proxy in vite.config.js.

---

## Deployment

| Service  | Platform | Configuration                                                                                                     |
| -------- | -------- | ----------------------------------------------------------------------------------------------------------------- |
| Frontend | Vercel   | Root directory: frontend. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY as environment variables.              |
| Backend  | Render   | Root directory: backend. Start command: node server.js. Add all backend environment variables. Set PORT to 10000. |
| Database | Supabase | No deployment needed. Already hosted.                                                                             |

The frontend/vercel.json rewrite rule forwards all /api/\* requests to the Render backend. No code changes are needed between local development and production.

---

## API Reference

| Method | Route                        | Auth   | Description                                   |
| ------ | ---------------------------- | ------ | --------------------------------------------- |
| GET    | /api/jobs                    | Public | List jobs with search, filter, and pagination |
| GET    | /api/jobs/:id                | Public | Single job details                            |
| POST   | /api/jobs                    | Admin  | Create a job listing                          |
| PUT    | /api/jobs/:id                | Admin  | Update a job listing                          |
| DELETE | /api/jobs/:id                | Admin  | Delete a job listing                          |
| POST   | /api/apply                   | User   | Submit a job application                      |
| GET    | /api/applications/mine       | User   | Current user's own applications               |
| GET    | /api/applications            | Admin  | All applications across all users             |
| PUT    | /api/applications/:id/status | Admin  | Update application status                     |
| DELETE | /api/applications/:id        | Admin  | Permanently delete an application             |
| PUT    | /api/applications/:id/hide   | User   | Hide application from own dashboard           |
| POST   | /api/admin/check             | User   | Verify admin credentials                      |
| GET    | /api/admin/users             | Admin  | List all registered users                     |
| GET    | /api/admin/analytics         | Admin  | Application analytics data                    |
| POST   | /api/ai/cover-letter         | User   | Generate cover letter via Gemini API          |

---

## Environment Variables Reference

### Backend

| Variable              | Description                           |
| --------------------- | ------------------------------------- |
| SUPABASE_URL          | Supabase project URL                  |
| SUPABASE_SERVICE_ROLE | Supabase service role secret key      |
| ADMIN_EMAIL           | Email address of the admin account    |
| ADMIN_SECRET          | Secret string required at admin login |
| GEMINI_API_KEY        | Google Gemini API key                 |
| PORT                  | 10000 on Render, 5000 locally         |

### Frontend

| Variable               | Description              |
| ---------------------- | ------------------------ |
| VITE_SUPABASE_URL      | Supabase project URL     |
| VITE_SUPABASE_ANON_KEY | Supabase anon public key |

---

## Known Limitations

- The admin panel button disappears on page refresh. This is because isAdmin is stored in React state which resets on refresh. The fix is to persist the state in sessionStorage or re-run the admin check on mount when a valid session exists. This will be addressed in a future update.
- The Render free tier sleeps after 15 minutes of inactivity. The first request after sleep takes up to 30 seconds. Subsequent requests are fast.

---

## Author

Syed Junaid
GitHub: https://github.com/junaid-2005
LinkedIn: https://www.linkedin.com/in/junaidsyed2525
Email: syedjunaid2525@gmail.com
