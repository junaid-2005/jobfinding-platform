import { supabase } from '../supabase.js'

/**
 * requireAdmin
 * ------------
 * This now checks TWO separate things before allowing access:
 *
 * 1. The database itself confirms this user's profile has
 *    is_admin = true. This is a permanent record, set once by you
 *    manually in SQL, not something the frontend or this request
 *    can change.
 *
 * 2. The request also includes the correct admin secret from your
 *    backend .env file, proving the person actually knows the
 *    password, not just that they happen to be using an account
 *    someone marked as admin.
 *
 * Both must be true. If either fails, we stop here and respond
 * with 403 Forbidden. The real route code never runs.
 *
 * This must always run AFTER requireAuth, since it needs
 * req.userId, which only requireAuth sets after verifying the
 * login token.
 */
export async function requireAdmin(req, res, next) {
  try {
    const adminSecretFromRequest = req.headers['x-admin-secret'] || req.body?.adminSecret
    const secretMatches = adminSecretFromRequest === process.env.ADMIN_SECRET

    if (!secretMatches) {
      return res.status(403).json({ error: 'Forbidden. Admin access only.' })
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', req.userId)
      .single()

    if (error || !profile?.is_admin) {
      return res.status(403).json({ error: 'Forbidden. Admin access only.' })
    }

    next()
  } catch {
    res.status(403).json({ error: 'Forbidden. Admin access only.' })
  }
}