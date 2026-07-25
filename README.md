# JobFinding Platform

A professional job board platform connecting talent with top companies worldwide.

## Features

- 🚀 **Browse Jobs** - Explore thousands of job opportunities from verified companies
- 💼 **Easy Apply** - Apply to jobs in seconds with our streamlined process
- 🔍 **Search** - Find jobs by title or company name
- 👨‍💼 **Admin Panel** - Add and manage job postings (admin only)
- 📱 **Responsive Design** - Works perfectly on desktop, tablet, and mobile devices

## Technology Stack

**Frontend:**
- React 19
- React Router DOM
- Vite
- CSS3 with Professional Color Palette

**Backend:**
- Node.js & Express
- CORS Enabled
- Mock Data Fallback (no database required to start)
- Optional Supabase Integration

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm

### Installation

1. **Backend Setup**
```bash
cd backend
npm install
npm start
```

The backend will run on `http://localhost:5000`

2. **Frontend Setup** (in a new terminal)
```bash
cd frontend
npm install
npm run dev
```

The frontend will run on `http://localhost:5173`

## Admin Panel Access

**URL:** `http://localhost:5173/admin`

**Default Admin Key:** `admin123`

### How to Add Jobs
1. Navigate to `/admin`
2. Enter the admin key: `admin123`
3. Click "Add New Job"
4. Fill in job title, company, and description
5. Click "Add Job"
6. The job will appear on the home page and jobs listing immediately

### How to Delete Jobs
1. In the admin panel, scroll to "Current Jobs"
2. Click the "Delete" button on any job card
3. Confirm the deletion

## Color Palette

The platform uses a professional, sophisticated color scheme:

- **Primary Dark:** `#0a0908`
- **Secondary Dark:** `#22333b`
- **Light Background:** `#eae0d5`
- **Accent:** `#c6ac8f`
- **Dark Accent:** `#5e503f`

## Project Structure

```
project/
├── backend/
│   ├── server.js         # Express server with API endpoints
│   ├── package.json      # Backend dependencies
│   └── .env.example      # Environment variables template
│
└── frontend/
    ├── src/
    │   ├── components/   # Reusable React components
    │   ├── pages/        # Page components (Home, Jobs, About, Admin, etc.)
    │   ├── App.jsx       # Main app component with routing
    │   ├── main.jsx      # React DOM render
    │   └── index.css     # Global styles
    ├── package.json      # Frontend dependencies
    └── vite.config.js    # Vite configuration
```

## Routing

- `/` - Home page with featured jobs
- `/jobs` - All jobs listing
- `/about` - About JobFinding
- `/apply/:id` - Job application form
- `/success` - Application confirmation page
- `/admin` - Admin panel (password protected)

## API Endpoints

**Public Endpoints:**
- `GET /api/jobs` - Get all jobs
- `GET /api/jobs/:id` - Get single job

**Admin Endpoints (require admin key):**
- `POST /api/jobs` - Create new job
- `DELETE /api/jobs/:id` - Delete job

## Notes

- The platform uses mock data by default (no database required)
- Admin key verification is simple (production should use proper authentication)
- Jobs are stored in memory and reset on server restart (use Supabase for persistence)
- Responsive design works on all screen sizes

## Future Enhancements

- Supabase database integration for job persistence
- User authentication and profiles
- Application tracking system
- Email notifications
- Advanced filtering and sorting
- Job recommendations based on user skills
- Analytics dashboard
