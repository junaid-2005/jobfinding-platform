import crypto from "node:crypto";

const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();

/** Constant-time string comparison (hashes first so lengths never leak). */
export const safeEqual = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));

const sign = (payload, secret) =>
  crypto.createHmac("sha256", secret).update(payload).digest("base64url");

/**
 * Short-lived admin session token, bound to one user id and signed with the
 * admin secret. The browser keeps this token (not the secret) so a page
 * refresh no longer logs the admin out.
 */
export const signAdminToken = ({ uid, secret, ttlMs, now = Date.now() }) => {
  const expiresAt = now + ttlMs;
  const payload = Buffer.from(JSON.stringify({ uid, exp: expiresAt })).toString("base64url");
  return { token: `${payload}.${sign(payload, secret)}`, expiresAt };
};

export const verifyAdminToken = (token, { uid, secret, now = Date.now() }) => {
  if (!secret || typeof token !== "string") return false;

  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return false;

  if (!safeEqual(sig, sign(payload, secret))) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.uid === uid && Number(data.exp) > now;
  } catch {
    return false;
  }
};
