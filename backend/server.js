import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { supabase } from "./supabase.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { requireAdmin } from "./middleware/requireAdmin.js";
import { loginRateLimit } from "./middleware/loginRateLimit.js";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

console.log("ADMIN_SECRET  :", process.env.ADMIN_SECRET ? "YES" : "NO");
console.log("ADMIN_EMAIL   :", process.env.ADMIN_EMAIL ? "YES" : "NO");
console.log("GEMINI_API_KEY:", process.env.GEMINI_API_KEY ? "YES" : "NO");

const MOCK_JOBS = [
  {
    id: "mock-1",
    title: "Senior React Developer",
    company: "TechNova Solutions",
    location: "Bangalore, India",
    type: "Full Time",
    status: "active",
    description:
      "Lead our frontend team building enterprise SaaS products.\n\nResponsibilities:\n- Build and maintain React applications\n- Write clean, testable TypeScript code\n- Mentor junior developers\n- Conduct code reviews\n\nRequirements:\n- 3+ years React experience\n- Strong TypeScript skills\n- REST API integration experience\n- Good communication skills",
    created_at: new Date().toISOString(),
  },
  {
    id: "mock-2",
    title: "Backend Engineer",
    company: "DataSphere Inc",
    location: "Remote",
    type: "Full Time",
    status: "active",
    description:
      "Build scalable REST APIs serving millions of requests daily.\n\nResponsibilities:\n- Design and build REST APIs with Node.js\n- Database schema design and optimization\n- AWS infrastructure management\n\nRequirements:\n- 2+ years Node.js experience\n- PostgreSQL proficiency\n- AWS familiarity",
    created_at: new Date().toISOString(),
  },
  {
    id: "mock-3",
    title: "ML Engineer Intern",
    company: "AISpark Labs",
    location: "Remote",
    type: "Internship",
    status: "active",
    description:
      "Work on real machine learning projects in production.\n\nResponsibilities:\n- Data preprocessing and EDA\n- Model training and evaluation\n- Writing clean Python code\n\nRequirements:\n- Strong Python skills\n- TensorFlow or PyTorch knowledge\n- Statistics fundamentals",
    created_at: new Date().toISOString(),
  },
  {
    id: "mock-4",
    title: "UI/UX Designer",
    company: "PixelCraft Studio",
    location: "Mumbai, India",
    type: "Full Time",
    status: "active",
    description:
      "Design intuitive interfaces for web and mobile products.\n\nResponsibilities:\n- Create wireframes and prototypes in Figma\n- Define and maintain design systems\n- Conduct user research\n\nRequirements:\n- Portfolio of UI/UX work\n- Figma proficiency\n- Accessibility knowledge",
    created_at: new Date().toISOString(),
  },
  {
    id: "mock-5",
    title: "DevOps Engineer",
    company: "CloudPeak Systems",
    location: "Hyderabad, India",
    type: "Full Time",
    status: "active",
    description:
      "Manage CI/CD pipelines and cloud infrastructure.\n\nResponsibilities:\n- Maintain Kubernetes clusters\n- Build automated deployment pipelines\n- Monitor system health\n\nRequirements:\n- Docker and Kubernetes\n- AWS certifications preferred\n- Bash scripting",
    created_at: new Date().toISOString(),
  },
  {
    id: "mock-6",
    title: "Data Analyst",
    company: "InsightFlow",
    location: "Pune, India",
    type: "Part Time",
    status: "active",
    description:
      "Turn raw data into actionable business insights.\n\nResponsibilities:\n- Build dashboards in Tableau\n- Write SQL queries for data extraction\n- Present findings to stakeholders\n\nRequirements:\n- Strong SQL\n- Tableau or Power BI\n- Statistical analysis skills",
    created_at: new Date().toISOString(),
  },
];

// ═══════════════════════════
// JOB ROUTES — public read, admin-only write
// ═══════════════════════════

app.get("/api/jobs", async (req, res) => {
  try {
    const { search, type, location, page = 0, limit = 9 } = req.query;
    const from = parseInt(page) * parseInt(limit);
    const to = from + parseInt(limit) - 1;

    let query = supabase
      .from("jobs")
      .select("*", { count: "exact" })
      .eq("status", "active");

    if (search && search.trim()) {
      query = query.textSearch("search_vector", search.trim(), {
        type: "websearch",
        config: "english",
      });
    }

    if (type && type !== "All") {
      query = query.eq("type", type);
    }

    if (location && location.trim()) {
      query = query.ilike("location", `%${location.trim()}%`);
    }

    query = query.order("created_at", { ascending: false }).range(from, to);

    const { data: jobs, error, count } = await query;
    if (error) throw error;

    const jobList =
      jobs && jobs.length > 0 ? jobs : parseInt(page) === 0 ? MOCK_JOBS : [];

    const realJobIds = jobList
      .map((j) => j.id)
      .filter((id) => !id.startsWith("mock"));
    let countMap = {};
    if (realJobIds.length > 0) {
      const { data: appRows } = await supabase
        .from("applications")
        .select("job_id")
        .in("job_id", realJobIds);
      appRows?.forEach((r) => {
        countMap[r.job_id] = (countMap[r.job_id] || 0) + 1;
      });
    }

    const jobsWithCounts = jobList.map((job) => ({
      ...job,
      applicant_count: countMap[job.id] || 0,
    }));

    res.json({
      jobs: jobsWithCounts,
      total: count ?? jobList.length,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil((count ?? jobList.length) / parseInt(limit)),
    });
  } catch (err) {
    res.json({
      jobs: MOCK_JOBS.map((j) => ({ ...j, applicant_count: 0 })),
      total: MOCK_JOBS.length,
      page: 0,
      limit: 9,
      totalPages: 1,
    });
  }
});

app.get("/api/jobs/:id", async (req, res) => {
  const mock = MOCK_JOBS.find((j) => j.id === req.params.id);
  if (mock) return res.json(mock);
  try {
    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", req.params.id)
      .single();
    if (error) throw error;
    res.json(data);
  } catch {
    res.status(404).json({ error: "Job not found" });
  }
});

// Admin only — add a job
app.post("/api/jobs", requireAuth, requireAdmin, async (req, res) => {
  const { title, company, location, description, type } = req.body;
  try {
    const { data, error } = await supabase
      .from("jobs")
      .insert([
        {
          title,
          company,
          location,
          description,
          type: type || "Full Time",
          status: "active",
        },
      ])
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin only — edit a job
app.put("/api/jobs/:id", requireAuth, requireAdmin, async (req, res) => {
  const { title, company, location, description, type } = req.body;
  try {
    const { data, error } = await supabase
      .from("jobs")
      .update({
        title,
        company,
        location,
        description,
        type: type || "Full Time",
      })
      .eq("id", req.params.id)
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin only — delete a job
app.delete("/api/jobs/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { error } = await supabase
      .from("jobs")
      .delete()
      .eq("id", req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════
// ADMIN CHECK — confirms admin status after a normal Supabase login
// ═══════════════════════════

app.post("/api/admin/check", loginRateLimit, requireAuth, async (req, res) => {
  const { adminSecret } = req.body;
  const secretMatches = adminSecret === process.env.ADMIN_SECRET;

  if (!secretMatches) {
    return res.json({ isAdmin: false });
  }

  try {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", req.userId)
      .single();

    if (error || !profile?.is_admin) {
      return res.json({ isAdmin: false });
    }

    res.json({ isAdmin: true });
  } catch {
    res.json({ isAdmin: false });
  }
});

// Admin only — list every registered user, for the Users tab.
// We deliberately select only id, email, is_admin, created_at —
// never anything sensitive like raw auth tokens.
app.get("/api/admin/users", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, email, is_admin, created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json(data || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════
// APPLICATION ROUTES
// ═══════════════════════════

// A logged-in user applies. We now record their verified user id,
// not just whatever email/name they typed.
app.post("/api/apply", requireAuth, async (req, res) => {
  const { job_id, job_title, name, resume_url, resume_path, message } =
    req.body;
  const email = req.userEmail;
  const user_id = req.userId;

  if (!job_id || !name)
    return res.status(400).json({ error: "Missing fields" });
  try {
    const { data: existing } = await supabase
      .from("applications")
      .select("id")
      .eq("job_id", job_id)
      .eq("user_id", user_id)
      .maybeSingle();
    if (existing)
      return res.status(409).json({ error: "Already applied for this job." });

    const { data, error } = await supabase
      .from("applications")
      .insert([
        {
          job_id,
          job_title,
          name,
          email,
          user_id,
          resume_url: resume_url || "",
          resume_path: resume_path || "",
          message: message || "",
          status: "Pending",
          admin_note: "",
          deleted_by_user: false,
        },
      ])
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// A logged-in user views ONLY their own applications.
app.get("/api/applications/mine", requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("applications")
      .select("*")
      .eq("user_id", req.userId)
      .eq("deleted_by_user", false)
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json(data || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin only — view every application from every user.
app.get("/api/applications", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("applications")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json(data || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin only — accept/reject/review an application, sends email.
app.put(
  "/api/applications/:id/status",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    const { status, admin_note } = req.body;
    try {
      const { data, error } = await supabase
        .from("applications")
        .update({ status, admin_note: admin_note || "" })
        .eq("id", req.params.id)
        .select()
        .single();
      if (error) throw error;

      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
);

// Admin only — permanently delete an application.
app.delete(
  "/api/applications/:id",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const { error } = await supabase
        .from("applications")
        .delete()
        .eq("id", req.params.id);
      if (error) throw error;
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
);

// A logged-in user hides their own application from their dashboard.
// We check req.userId — the verified identity — NOT a value sent
// in the request body. This is the fix for the original security gap:
// a user can no longer hide/affect another user's application by
// editing the request, because ownership is checked against the
// database row's real user_id, matched against the verified token.
app.put("/api/applications/:id/hide", requireAuth, async (req, res) => {
  try {
    const { data: existing, error: fetchError } = await supabase
      .from("applications")
      .select("user_id")
      .eq("id", req.params.id)
      .single();

    if (fetchError || !existing) {
      return res.status(404).json({ error: "Application not found." });
    }

    if (existing.user_id !== req.userId) {
      return res.status(403).json({
        error: "You do not have permission to modify this application.",
      });
    }

    const { error } = await supabase
      .from("applications")
      .update({ deleted_by_user: true })
      .eq("id", req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════
// ADMIN ANALYTICS
// ═══════════════════════════

app.get("/api/admin/analytics", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { data: apps } = await supabase
      .from("applications")
      .select("job_title, status");

    const statusCount = { Pending: 0, Reviewed: 0, Accepted: 0, Rejected: 0 };
    const jobCount = {};

    apps?.forEach((app) => {
      const s = app.status || "Pending";
      statusCount[s] = (statusCount[s] || 0) + 1;
      jobCount[app.job_title] = (jobCount[app.job_title] || 0) + 1;
    });

    const topJobs = Object.entries(jobCount)
      .map(([title, count]) => ({
        title: title.length > 20 ? title.slice(0, 20) + "..." : title,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const statusData = Object.entries(statusCount).map(([name, value]) => ({
      name,
      value,
    }));

    res.json({
      topJobs,
      statusData,
      totalApplications: apps?.length || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════
// AI COVER LETTER — Gemini 3.1 Flash, 3 uses per user per day
// ═══════════════════════════

const AI_LIMIT = 3;

app.post("/api/ai/cover-letter", requireAuth, async (req, res) => {
  const { jobTitle, company, location, jobDescription, userName } = req.body;
  const userId = req.userId;

  if (!process.env.GEMINI_API_KEY)
    return res.status(503).json({ error: "AI not configured" });
  try {
    const { data: count } = await supabase.rpc("get_ai_usage_today", {
      uid: userId,
      feat: "cover_letter",
    });
    if (count >= AI_LIMIT) {
      return res.status(429).json({
        error: `AI limit reached (${AI_LIMIT}/day). Try again tomorrow.`,
        used: count,
        limit: AI_LIMIT,
      });
    }
    const desc = (jobDescription || "").substring(0, 400).replace(/\n+/g, " ");
    const prompt = `Write a professional cover letter. Role: ${jobTitle} at ${company}${location ? `, ${location}` : ""}. ${desc ? `Job brief: ${desc}` : ""} Applicant: ${userName || "the applicant"}. Rules: under 180 words, 3 paragraphs, warm and professional tone, start with "Dear Hiring Manager,", end with "Sincerely, ${userName || "the applicant"}". Output only the letter text, nothing else.`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.65, maxOutputTokens: 350 },
        }),
      },
    );

    if (!geminiRes.ok)
      return res
        .status(502)
        .json({ error: "AI unavailable. Please write manually." });

    const geminiData = await geminiRes.json();
    const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text)
      return res
        .status(502)
        .json({ error: "AI returned empty. Please write manually." });

    await supabase
      .from("ai_usage")
      .insert([{ user_id: userId, feature: "cover_letter" }]);

    res.json({
      coverLetter: text,
      used: count + 1,
      remaining: AI_LIMIT - count - 1,
      limit: AI_LIMIT,
    });
  } catch (err) {
    res.status(500).json({ error: "AI error. Please write manually." });
  }
});

// ═══════════════════════════
// START SERVER
// ═══════════════════════════

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
