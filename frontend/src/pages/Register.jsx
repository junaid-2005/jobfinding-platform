import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../AuthContext";
import {
  Eye,
  EyeOff,
  UserPlus,
  FileText,
  Award,
  Briefcase,
} from "lucide-react";

const LEFT_FEATURES = [
  {
    icon: UserPlus,
    title: "Create Your Account",
    desc: "Register in seconds and start exploring hundreds of job opportunities from different companies.",
  },
  {
    icon: Briefcase,
    title: "Apply to Jobs Easily",
    desc: "Browse available jobs and submit your applications through a clean and simple interface.",
  },
  {
    icon: FileText,
    title: "Upload Your Resume",
    desc: "Upload your PDF resume while applying for jobs and manage all your applications from one dashboard.",
  },
  {
    icon: Award,
    title: "AI Cover Letter Generator",
    desc: "Generate a professional cover letter using Gemini AI for any job. Limited to 3 generations per day.",
  },
];

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error: signUpError } = await signUp(email, password);

      if (signUpError) throw signUpError;

      navigate("/");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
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
            <h2>Join thousands of job seekers</h2>
            <p>
              Create your free account and start applying for jobs in just a few
              minutes.
            </p>
          </div>

          <div className="auth-split-features">
            {LEFT_FEATURES.map((f, i) => {
              const Icon = f.icon;

              return (
                <motion.div
                  key={i}
                  className="auth-split-feature"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.1 + i * 0.08 }}
                >
                  <div className="auth-split-feature-icon">
                    <Icon size={16} />
                  </div>

                  <div className="auth-split-feature-text">
                    <strong>{f.title}</strong>
                    <span>{f.desc}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="auth-split-note">
            Your account is ready immediately after registration. Start browsing
            jobs, apply with your resume, and track your applications from your
            dashboard.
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
            <h1>Create your account</h1>
            <p>Start applying to jobs in minutes</p>
          </div>

          {error && <div className="auth-error-box">{error}</div>}

          <form className="auth-split-form" onSubmit={handleRegister}>
            <div className="form-group">
              <label>Email address</label>

              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />

              <span className="form-hint">
                Use an email address that you'll remember for signing in to your
                account.
              </span>
            </div>

            <div className="form-group">
              <label>Password</label>

              <div className="password-field">
                <input
                  type={showPass ? "text" : "password"}
                  placeholder="At least 8 characters, 1 uppercase, 1 number"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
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
              <label>Confirm password</label>

              <div className="password-field">
                <input
                  type={showPass ? "text" : "password"}
                  placeholder="Repeat your password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="auth-switch-text">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
