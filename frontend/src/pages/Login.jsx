import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../AuthContext";
import {
  Eye,
  EyeOff,
  Briefcase,
  LayoutDashboard,
  Shield,
  Sparkles,
} from "lucide-react";

const LEFT_FEATURES = [
  {
    icon: Briefcase,
    title: "Discover Career Opportunities",
    desc: "Browse internships, full-time, part-time, and remote opportunities from companies across different industries.",
  },
  {
    icon: LayoutDashboard,
    title: "Manage Applications",
    desc: "Keep track of every application from one organized dashboard with real-time status management.",
  },
  {
    icon: Sparkles,
    title: "AI Cover Letter Generator",
    desc: "Generate professional, role-specific cover letters in seconds using built-in Gemini AI assistance.",
  },
  {
    icon: Shield,
    title: "Secure & Reliable",
    desc: "Your account and application data are protected with secure authentication and industry-standard practices.",
  },
];

export default function Login() {
  const { signIn, checkAdminStatus } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [adminSecret, setAdminSecret] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { error: signInError } = await signIn(email, password);

      if (signInError) throw signInError;

      const isAdmin = adminSecret ? await checkAdminStatus(adminSecret) : false;

      navigate(isAdmin ? "/admin" : "/");
    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setLoading(false);
      setAdminSecret("");
    }
  };

  return (
    <div className="auth-split-page">
      <motion.div
        className="auth-split-left"
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="auth-split-left-inner">
          <div className="auth-split-brand">
            <div className="auth-split-logo-box">
              <span className="auth-split-logo-text">JF</span>
            </div>

            <span className="auth-split-brand-name">JobFinding</span>
          </div>

          <div className="auth-split-headline">
            <h2>Build Your Career with Confidence</h2>

            <p>
              Sign in to access your personalized dashboard, discover new
              opportunities, and manage your complete job search journey.
            </p>
          </div>

          <div className="auth-split-features">
            {LEFT_FEATURES.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <motion.div
                  key={index}
                  className="auth-split-feature"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: 0.1 + index * 0.08,
                  }}
                >
                  <div className="auth-split-feature-icon">
                    <Icon size={16} />
                  </div>

                  <div className="auth-split-feature-text">
                    <strong>{feature.title}</strong>
                    <span>{feature.desc}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="auth-split-note">
            One secure account gives you access to job discovery, application
            tracking, AI-powered cover letters, and a streamlined hiring
            experience.
          </div>
        </div>
      </motion.div>

      <motion.div
        className="auth-split-right"
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="auth-split-form-wrap">
          <div className="auth-split-form-header">
            <h1>Welcome Back</h1>

            <p>Sign in to continue your job search journey.</p>
          </div>

          {error && <div className="auth-error-box">{error}</div>}

          <form className="auth-split-form" onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email Address</label>

              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>

              <div className="password-field">
                <input
                  type={showPass ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPass(!showPass)}
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>
                Admin Secret{" "}
                <span className="form-hint-inline">(Optional)</span>
              </label>

              <input
                type="password"
                placeholder="Enter admin secret"
                value={adminSecret}
                onChange={(e) => setAdminSecret(e.target.value)}
                autoComplete="off"
              />
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
            >
              {loading ? "Signing you in..." : "Sign In"}
            </button>
          </form>

          <p className="auth-switch-text">
            Don't have an account? <Link to="/register">Create Account</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
