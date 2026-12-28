import { rateLimit } from "express-rate-limit";

const handler = (message) => (req, res) =>
  res.status(429).json({ error: message, code: "rate_limited" });

const base = { standardHeaders: "draft-8", legacyHeaders: false };

/** Loose per-IP limit on everything. */
export const generalLimiter = () =>
  rateLimit({
    ...base,
    windowMs: 15 * 60 * 1000,
    limit: 1500, // coarse flood guard; behind Vercel many users share one proxy IP
    handler: handler("Too many requests. Please slow down."),
  });

/**
 * Per-ACCOUNT limits. They run after requireAuth and key on the verified user
 * id, so they stay correct behind proxies and one user can never lock out another.
 */
const perUser = (windowMs, limit, message) =>
  rateLimit({
    ...base,
    windowMs,
    limit,
    keyGenerator: (req) => `u:${req.userId}`,
    handler: handler(message),
  });

export const adminAttemptLimiter = () =>
  perUser(15 * 60 * 1000, 10, "Too many admin login attempts. Try again in 15 minutes.");

export const aiLimiter = () =>
  perUser(60 * 1000, 6, "Too many AI requests. Please wait a minute.");

export const applyLimiter = () =>
  perUser(60 * 60 * 1000, 30, "Too many applications. Please try again later.");
