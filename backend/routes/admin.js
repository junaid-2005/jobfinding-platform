import { Router } from "express";
import { safeEqual, signAdminToken } from "../lib/adminToken.js";
import { rangeFor } from "../lib/pagination.js";
import { adminCheckBody, adminListQuery } from "../lib/schemas.js";
import { requireAuth, requireAdmin, isAdminInDb } from "../middleware/auth.js";
import { adminAttemptLimiter } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";

export const adminRouter = ({ supabase, config }) => {
  const router = Router();
  const auth = requireAuth(supabase);
  const admin = requireAdmin(supabase, config);

  // Step-up login: correct secret AND is_admin in the database => signed session token.
  router.post("/check", auth, adminAttemptLimiter(), validate({ body: adminCheckBody }), async (req, res) => {
    const secretOk = !!config.adminSecret && safeEqual(req.valid.body.adminSecret, config.adminSecret);
    if (!secretOk || !(await isAdminInDb(supabase, req.userId))) {
      return res.json({ isAdmin: false });
    }

    const { token, expiresAt } = signAdminToken({
      uid: req.userId,
      secret: config.adminSecret,
      ttlMs: config.adminSessionMs,
    });
    res.json({ isAdmin: true, token, expiresAt });
  });

  // Lets the frontend restore the admin session after a page refresh.
  router.get("/status", auth, admin, (req, res) => res.json({ isAdmin: true }));

  router.get("/users", auth, admin, validate({ query: adminListQuery }), async (req, res) => {
    const { page, limit } = req.valid.query;
    const { from, to } = rangeFor(page, limit);

    const { data, error, count } = await supabase
      .from("profiles")
      .select("id, email, is_admin, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (error) throw error;

    res.set("X-Total-Count", String(count ?? (data || []).length));
    res.json(data || []);
  });

  router.get("/analytics", auth, admin, async (req, res) => {
    const { data, error } = await supabase.rpc("admin_analytics");
    if (error) throw error;
    res.json(data);
  });

  return router;
};
