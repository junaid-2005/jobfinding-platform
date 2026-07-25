import { createContext, useContext, useEffect, useState, useRef } from "react";
import { supabase } from "./supabaseClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // The admin secret is stored only in memory (a ref, never in
  // localStorage or state that gets serialised anywhere). It is
  // sent as a header on every admin API call so the backend can
  // re-verify it server-side on every single request.
  const adminSecretRef = useRef(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data?.session?.user ?? null);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_e, session) => {
        setUser(session?.user ?? null);
        if (!session?.user) {
          setIsAdmin(false);
          adminSecretRef.current = null;
        }
      },
    );
    return () => listener?.subscription.unsubscribe();
  }, []);

  const getToken = async () => {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  };

  // Returns headers for every backend request.
  // Always includes Authorization (login token).
  // Includes x-admin-secret when the admin is logged in.
  const getAuthHeaders = async () => {
    const token = await getToken();
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(adminSecretRef.current
        ? { "x-admin-secret": adminSecretRef.current }
        : {}),
    };
    return headers;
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
    adminSecretRef.current = null;
    return supabase.auth.signOut();
  };

  // Called once after a successful Supabase login when the user
  // typed an admin secret. Sends the secret to the backend for
  // verification. If the backend confirms admin status, we store
  // the secret in memory so every subsequent admin API call can
  // include it as a header for re-verification server-side.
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
          "x-admin-secret": adminSecret,
        },
        body: JSON.stringify({ adminSecret }),
      });
      const data = await res.json();
      if (data.isAdmin) {
        adminSecretRef.current = adminSecret;
        setIsAdmin(true);
        return true;
      } else {
        adminSecretRef.current = null;
        setIsAdmin(false);
        return false;
      }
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
