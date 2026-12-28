import { Router } from "express";
import { AppError } from "../lib/AppError.js";
import { rangeFor } from "../lib/pagination.js";
import { adminListQuery, applyBody, numericId, statusBody, uuid } from "../lib/schemas.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { applyLimiter } from "../middleware/rateLimit.js";
import { validate, z } from "../middleware/validate.js";

const idParam = z.object({ id: numericId });
const RESUME_PATH = /^[0-9a-f-]{36}\/resume\.pdf$/i;
const FINAL_STATUSES = ["Accepted", "Rejected"];

export const applicationsRouter = ({ supabase, config }) => {
  const router = Router();
  const auth = requireAuth(supabase);
  const admin = requireAdmin(supabase, config);

  // A logged-in user applies. Everything that matters is read from the
  // database or the verified token, never trusted from the request body.
  router.post("/apply", auth, applyLimiter(), validate({ body: applyBody }), async (req, res) => {
    const { job_id, name, resume_path, message } = req.valid.body;

    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .select("id, title, status")
      .eq("id", job_id)
      .maybeSingle();
    if (jobError) throw jobError;
    if (!job || job.status !== "active") {
      throw new AppError(404, "This job does not exist or is no longer open.", "job_closed");
    }

    if (resume_path !== `${req.userId}/resume.pdf`) {
      throw new AppError(400, "Invalid resume reference.", "bad_resume");
    }
    const { data: files, error: listError } = await supabase.storage
      .from(config.resumeBucket)
      .list(req.userId, { limit: 1, search: "resume.pdf" });
    if (listError) throw listError;
    if (!files || files.length === 0) {
      throw new AppError(400, "Please upload your resume first.", "no_resume");
    }

    const { data: existing } = await supabase
      .from("applications")
      .select("id")
      .eq("job_id", job_id)
      .eq("user_id", req.userId)
      .maybeSingle();
    if (existing) throw new AppError(409, "Already applied for this job.", "duplicate");

    const { data, error } = await supabase
      .from("applications")
      .insert([
        {
          job_id,
          job_title: job.title,
          name,
          email: req.userEmail,
          user_id: req.userId,
          resume_url: "",
          resume_path,
          message,
          status: "Pending",
          admin_note: "",
          deleted_by_user: false,
        },
      ])
      .select()
      .single();

    // The unique (job_id, user_id) index catches two simultaneous requests.
    if (error?.code === "23505") throw new AppError(409, "Already applied for this job.", "duplicate");
    if (error) throw error;
    res.json(data);
  });

  router.get("/applications/mine", auth, async (req, res) => {
    const { data, error } = await supabase
      .from("applications")
      .select("*")
      .eq("user_id", req.userId)
      .eq("deleted_by_user", false)
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json(data || []);
  });

  router.get("/applications", auth, admin, validate({ query: adminListQuery }), async (req, res) => {
    const { page, limit } = req.valid.query;
    const { from, to } = rangeFor(page, limit);

    const { data, error, count } = await supabase
      .from("applications")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (error) throw error;

    res.set("X-Total-Count", String(count ?? (data || []).length));
    res.json(data || []);
  });

  // Review rules (enforced here, not just hidden in the UI):
  //  * an admin can never review their OWN application (conflict of interest)
  //  * Accepted and Rejected are final decisions; they cannot be flipped later
  //    (the same decision may be re-sent to correct the message to the applicant)
  router.put("/applications/:id/status", auth, admin, validate({ params: idParam, body: statusBody }), async (req, res) => {
    const { status, admin_note } = req.valid.body;
    const id = req.valid.params.id;

    const { data: current, error: findError } = await supabase
      .from("applications")
      .select("id, user_id, status")
      .eq("id", id)
      .maybeSingle();
    if (findError) throw findError;
    if (!current) throw new AppError(404, "Application not found.", "not_found");

    if (current.user_id === req.userId) {
      throw new AppError(403, "You cannot review your own application.", "self_review");
    }
    if (FINAL_STATUSES.includes(current.status) && current.status !== status) {
      throw new AppError(
        409,
        `This application is already ${current.status}. A final decision cannot be changed.`,
        "decision_final",
      );
    }

    const { data, error } = await supabase
      .from("applications")
      .update({ status, admin_note })
      .eq("id", id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new AppError(404, "Application not found.", "not_found");
    res.json(data);
  });

  router.delete("/applications/:id", auth, admin, validate({ params: idParam }), async (req, res) => {
    const { error } = await supabase.from("applications").delete().eq("id", req.valid.params.id);
    if (error) throw error;
    res.json({ success: true });
  });

  // Admin gets a 60-second signed link to an applicant's PDF (the bucket is private).
  router.get("/applications/:id/resume", auth, admin, validate({ params: idParam }), async (req, res) => {
    const { data: app, error } = await supabase
      .from("applications")
      .select("resume_path")
      .eq("id", req.valid.params.id)
      .maybeSingle();
    if (error) throw error;
    if (!app?.resume_path || !RESUME_PATH.test(app.resume_path)) {
      throw new AppError(404, "No resume on file for this application.", "no_resume");
    }

    const { data: signed, error: signError } = await supabase.storage
      .from(config.resumeBucket)
      .createSignedUrl(app.resume_path, 60);
    if (signError || !signed?.signedUrl) throw new AppError(404, "Resume file not found.", "no_resume");
    res.json({ url: signed.signedUrl });
  });

  router.put("/applications/:id/hide", auth, validate({ params: idParam }), async (req, res) => {
    const { data: existing, error } = await supabase
      .from("applications")
      .select("user_id")
      .eq("id", req.valid.params.id)
      .maybeSingle();
    if (error) throw error;
    if (!existing) throw new AppError(404, "Application not found.", "not_found");
    if (existing.user_id !== req.userId) {
      throw new AppError(403, "You do not have permission to modify this application.", "forbidden");
    }

    const { error: updateError } = await supabase
      .from("applications")
      .update({ deleted_by_user: true })
      .eq("id", req.valid.params.id);
    if (updateError) throw updateError;
    res.json({ success: true });
  });

  return router;
};

export { uuid };
