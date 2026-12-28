import { AppError } from "../lib/AppError.js";
import { verifyAdminToken } from "../lib/adminToken.js";

/** Verifies the Supabase login token and sets req.userId / req.userEmail. */
export const requireAuth = (supabase) => async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
  if (!token) throw new AppError(401, "Not logged in.", "no_token");

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    throw new AppError(401, "Your session is invalid or has expired. Please log in again.", "unauthorized");
  }

  req.userId = data.user.id;
  req.userEmail = data.user.email;
  next();
};

/** True when the profile row says is_admin (the database is the source of truth). */
export const isAdminInDb = async (supabase, userId) => {
  const { data, error } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.is_admin === true;
};

/**
 * Runs after requireAuth. An admin needs BOTH a valid signed admin session
 * token (obtained with the admin secret) AND is_admin = true in the database.
 * With no ADMIN_SECRET configured, nobody is an admin (fails closed).
 */
export const requireAdmin = (supabase, config) => async (req, res, next) => {
  const forbidden = new AppError(403, "Forbidden. Admin access only.", "forbidden");

  const ok = verifyAdminToken(req.headers["x-admin-token"], {
    uid: req.userId,
    secret: config.adminSecret,
  });
  if (!ok) throw forbidden;

  if (!(await isAdminInDb(supabase, req.userId))) throw forbidden;
  next();
};
