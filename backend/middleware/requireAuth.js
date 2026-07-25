import { supabase } from "../supabase.js";

/**
 * requireAuth
 * -----------
 * Use this on any route where you need to know WHO is making the
 * request, and you need to be sure they are really logged in.
 *
 * How it works, step by step:
 * 1. The frontend sends the user's login token in a header called
 *    "Authorization", formatted like: "Bearer <the-token>"
 * 2. This function reads that header.
 * 3. It asks Supabase: "is this token real, and if so, whose is it?"
 * 4. If Supabase says the token is invalid/expired/missing, we stop
 *    here and send back 401 Unauthorized. The real route code below
 *    never runs.
 * 5. If Supabase confirms the token is real, we attach the verified
 *    user's id to req.userId and req.userEmail, then call next()
 *    to let the actual route handle the request.
 *
 * IMPORTANT: req.userId here is NEVER something the browser typed
 * or claimed. It is the value Supabase itself confirmed from the
 * token. This is what makes it trustworthy.
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ error: "Not logged in." });
    }

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return res
        .status(401)
        .json({
          error: "Your session is invalid or has expired. Please log in again.",
        });
    }

    // Attach the verified identity to the request so every route
    // after this point can trust req.userId completely.
    req.userId = data.user.id;
    req.userEmail = data.user.email;

    next();
  } catch (err) {
    res
      .status(401)
      .json({ error: "Could not verify your login. Please log in again." });
  }
}
