const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

/** All configuration in one place. Pass a plain object in tests. */
export const loadConfig = (e = process.env) => ({
  isProd: e.NODE_ENV === "production",
  port: toInt(e.PORT, 5000),

  // Comma-separated browser origins that may call the API directly.
  clientUrls: (e.CLIENT_URL || "https://jobfinding-platform.vercel.app,http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),

  // Number of proxy hops in front of the app (Render = 1). 0 disables.
  trustProxy: toInt(e.TRUST_PROXY, 1),

  // Admin step-up secret. If it is missing, ALL admin access is denied.
  adminSecret: e.ADMIN_SECRET || "",
  adminSessionMs: toInt(e.ADMIN_SESSION_HOURS, 8) * 60 * 60 * 1000,

  geminiKey: e.GEMINI_API_KEY || "",
  geminiModel: e.GEMINI_MODEL || "gemini-3.1-flash-lite",
  aiDailyLimit: toInt(e.AI_DAILY_LIMIT, 3),

  resumeBucket: "resumes",
});
