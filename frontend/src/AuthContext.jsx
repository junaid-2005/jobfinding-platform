import { createContext, useContext, useEffect, useState, useRef } from "react";
import { supabase } from "./supabaseClient";

const AuthContext = createContext(null);

// The admin secret is typed once at login and exchanged for a signed,
// short-lived session token. Only that token is kept (in sessionStorage, so it
// is cleared when the tab closes). The raw secret is never stored, and a page
// refresh no longer logs the admin out.
const ADMIN_SESSION_KEY = "jf_admin_session";

const readAdminToken = () => {
  try {
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const { token, expiresAt } = JSON.parse(raw);
    if (!token || !(expiresAt > Date.now())) {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      return null;
    }
    return token;
  } catch {
    return null;
  }
};

const saveAdminToken = (token, expiresAt) => {
  try {
    sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ token, expiresAt }));
  } catch {
    /* storage unavailable: the admin session just won't survive a refresh */
  }
};

const clearAdminToken = () => {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    /* nothing to clear */
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const adminTokenRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    // Ask the server whether the saved admin token is still valid.
    // `loading` stays true until this finishes, so the admin page never
    // redirects away while the session is being restored.
    const restoreAdmin = async (session) => {
      const saved = readAdminToken();
      if (!saved || !session?.access_token) return false;
      try {
        const res = await fetch("/api/admin/status", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "x-admin-token": saved,
          },
        });
        if (res.ok) {
          adminTokenRef.current = saved;
          return true;
        }
        if (res.status === 401 || res.status === 403) clearAdminToken();
      } catch {
        /* network error: keep the token and treat as not admin for now */
      }
      return false;
    };

    supabase.auth.getSession().then(async ({ data }) => {
      const session = data?.session ?? null;
      const admin = session ? await restoreAdmin(session) : false;
      if (cancelled) return;
      setUser(session?.user ?? null);
      setIsAdmin(admin);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        setIsAdmin(false);
        adminTokenRef.current = null;
        clearAdminToken();
      }
    });

    return () => {
      cancelled = true;
      listener?.subscription.unsubscribe();
    };
  }, []);

  const getToken = async () => {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  };

  // Headers for every backend request: the login token, plus the admin
  // session token when this browser has an active admin session.
  const getAuthHeaders = async () => {
    const token = await getToken();
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(adminTokenRef.current ? { "x-admin-token": adminTokenRef.current } : {}),
    };
  };

  const validatePassword = (password) => {
    if (password.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Z]/.test(password))
      return "Password must include at least one uppercase letter.";
    if (!/[0-9]/.test(password))
      return "Password must include at least one number.";
    return null;
  };

  const signUp = async (email, password) => {
    const err = validatePassword(password);
    if (err) return { data: null, error: { message: err } };
    return supabase.auth.signUp({ email, password });
  };

  const signIn = async (email, password) => {
    return supabase.auth.signInWithPassword({ email, password });
  };

  const signOut = async () => {
    setIsAdmin(false);
    adminTokenRef.current = null;
    clearAdminToken();
    return supabase.auth.signOut();
  };

  // Called once after login when the user typed an admin secret. The server
  // checks the secret AND the database admin flag, then returns a signed
  // session token that we keep instead of the secret.
  const checkAdminStatus = async (adminSecret) => {
    if (!adminSecret) return false;
    const token = await getToken();
    if (!token) return false;
    try {
      const res = await fetch("/api/admin/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ adminSecret }),
      });
      const data = await res.json();
      if (data.isAdmin && data.token) {
        adminTokenRef.current = data.token;
        saveAdminToken(data.token, data.expiresAt);
        setIsAdmin(true);
        return true;
      }
      adminTokenRef.current = null;
      clearAdminToken();
      setIsAdmin(false);
      return false;
    } catch {
      setIsAdmin(false);
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        loading,
        signIn,
        signUp,
        signOut,
        getToken,
        getAuthHeaders,
        checkAdminStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
