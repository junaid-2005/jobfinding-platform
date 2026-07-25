/**
 * loginRateLimit
 * --------------
 * Stops someone from rapidly trying thousands of passwords against
 * one email address in a short time (this is called a "brute force"
 * attack). Without this, nothing would stop an attacker's script
 * from guessing passwords as fast as their internet connection allows.
 *
 * How it works, in plain terms:
 * 1. We keep a simple count, in server memory, of how many times
 *    each IP address has tried to log in recently.
 * 2. If one IP address tries more than 10 times within 15 minutes,
 *    we block further attempts from that IP for the rest of the
 *    15-minute window and respond with 429 (Too Many Requests).
 * 3. After 15 minutes with no new attempts, the count resets.
 *
 * NOTE: this is a simple in-memory limiter, good enough for a
 * single-server project. If you ever deploy across multiple server
 * instances, you would move this counting into Redis or a database
 * instead of memory, since memory is not shared between instances.
 */

const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 10;

export function loginRateLimit(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress || "unknown";
  const now = Date.now();

  const record = attempts.get(ip) || { count: 0, windowStart: now };

  if (now - record.windowStart > WINDOW_MS) {
    record.count = 0;
    record.windowStart = now;
  }

  record.count += 1;
  attempts.set(ip, record);

  if (record.count > MAX_ATTEMPTS) {
    const secondsLeft = Math.ceil(
      (WINDOW_MS - (now - record.windowStart)) / 1000,
    );
    return res.status(429).json({
      error: `Too many login attempts. Please try again in ${Math.ceil(secondsLeft / 60)} minute(s).`,
    });
  }

  next();
}
