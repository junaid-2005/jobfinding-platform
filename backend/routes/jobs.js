import { Router } from "express";
import { AppError } from "../lib/AppError.js";
import { escapeLike } from "../lib/escapeLike.js";
import { rangeFor } from "../lib/pagination.js";
import { jobListQuery, jobBody, uuid } from "../lib/schemas.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { validate, z } from "../middleware/validate.js";

const idParam = z.object({ id: uuid });

export const jobsRouter = ({ supabase, config }) => {
  const router = Router();
  const auth = requireAuth(supabase);
  const admin = requireAdmin(supabase, config);

  router.get("/", validate({ query: jobListQuery }), async (req, res) => {
    const { search, type, location, page, limit } = req.valid.query;

    let query = supabase.from("jobs").select("*", { count: "exact" }).eq("status", "active");
    if (search) query = query.textSearch("search_vector", search, { type: "websearch", config: "english" });
    if (type && type !== "All") query = query.eq("type", type);
    if (location) query = query.ilike("location", `%${escapeLike(location)}%`);

    const { from, to } = rangeFor(page, limit);
    const { data, error, count } = await query.order("created_at", { ascending: false }).range(from, to);

    // Never invent listings: if the database is down, say so.
    if (error) {
      console.error("jobs list failed:", error.message);
      throw new AppError(503, "Jobs are temporarily unavailable. Please try again.", "db_unavailable");
    }

    const jobs = data || [];
    const counts = {};
    if (jobs.length > 0) {
      const { data: rows, error: countError } = await supabase.rpc("job_applicant_counts", {
        p_job_ids: jobs.map((j) => j.id),
      });
      if (countError) console.error("applicant counts failed:", countError.message);
      for (const r of rows || []) counts[r.job_id] = Number(r.applicants);
    }

    const total = count ?? jobs.length;
    res.json({
      jobs: jobs.map((j) => ({ ...j, applicant_count: counts[j.id] || 0 })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  });

  router.get("/:id", validate({ params: idParam }), async (req, res) => {
    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", req.valid.params.id)
      .eq("status", "active")
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new AppError(404, "Job not found.", "not_found");
    res.json(data);
  });

  router.post("/", auth, admin, validate({ body: jobBody }), async (req, res) => {
    const { data, error } = await supabase
      .from("jobs")
      .insert([{ ...req.valid.body, status: "active" }])
      .select()
      .single();
    if (error) throw error;
    res.status(201).json(data);
  });

  router.put("/:id", auth, admin, validate({ params: idParam, body: jobBody }), async (req, res) => {
    const { data, error } = await supabase
      .from("jobs")
      .update(req.valid.body)
      .eq("id", req.valid.params.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new AppError(404, "Job not found.", "not_found");
    res.json(data);
  });

  router.delete("/:id", auth, admin, validate({ params: idParam }), async (req, res) => {
    const { error } = await supabase.from("jobs").delete().eq("id", req.valid.params.id);
    if (error) throw error;
    res.json({ success: true });
  });

  return router;
};
