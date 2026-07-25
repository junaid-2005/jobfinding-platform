import { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sun,
  Moon,
  Menu,
  X,
  ChevronDown,
  Layers,
  LayoutDashboard,
  Briefcase,
  User,
  ShieldCheck,
  LogOut,
} from "lucide-react";

import userIcon from "../assets/user.png";
import { useTheme } from "../ThemeContext";
import { useAuth } from "../AuthContext";

export default function Navbar({ splashDone }) {
  const location = useLocation();
  const navigate = useNavigate();

  const { isDark, toggleTheme } = useTheme();
  const { user, isAdmin, signOut } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dropdownRef = useRef(null);

  const navLinks = [
    { path: "/", label: "Home" },
    { path: "/jobs", label: "Browse Jobs" },
    { path: "/about", label: "About" },
    { path: "/for-employers", label: "For Employers", isCta: true },
  ];

  const userEmail = user?.email || "Guest";
  const userInitial = userEmail.charAt(0).toUpperCase();

  const isActive = (path) => location.pathname === path;

  const closeMenus = () => {
    setDropdownOpen(false);
    setMobileOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    closeMenus();
    navigate("/");
  };

  useEffect(() => {
    const outsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };

    const escClose = (e) => {
      if (e.key === "Escape") {
        closeMenus();
      }
    };

    const resize = () => {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      }
    };

    document.addEventListener("mousedown", outsideClick);
    document.addEventListener("keydown", escClose);
    window.addEventListener("resize", resize);

    return () => {
      document.removeEventListener("mousedown", outsideClick);
      document.removeEventListener("keydown", escClose);
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    closeMenus();
  }, [location.pathname]);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <motion.div
            layoutId="logo-mark"
            className="brand-icon"
            transition={{
              duration: 0.6,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <Layers size={20} strokeWidth={2} />
          </motion.div>

          <motion.div
            className="brand-copy"
            initial={splashDone ? { opacity: 0, x: -10 } : false}
            animate={splashDone ? { opacity: 1, x: 0 } : false}
            transition={{
              duration: 0.45,
              delay: 0.2,
            }}
          >
            <span className="brand-title">
              Job
              <span className="brand-accent">Finding</span>
            </span>

            <span className="brand-subtitle">Career Platform</span>
          </motion.div>
        </Link>

        <nav className="navbar-links" aria-label="Primary Navigation">
          <ul className="navbar-links-list">
            {navLinks.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`navbar-link ${
                    isActive(item.path) ? "active" : ""
                  } ${item.isCta ? "navbar-link-cta" : ""}`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="navbar-actions">
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label="Toggle Theme"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {!user && (
            <div className="auth-buttons">
              <Link to="/login" className="auth-link">
                Sign In
              </Link>

              <Link to="/register" className="auth-cta">
                Get Started
              </Link>
            </div>
          )}

          {user && (
            <div className="user-menu" ref={dropdownRef}>
              <button
                className="user-menu-trigger"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
              >
                <img src={userIcon} alt="" className="user-menu-avatar" />

                <span className="user-menu-label">{userInitial}</span>

                <ChevronDown size={15} />
              </button>
              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    className="user-menu-panel"
                    initial={{
                      opacity: 0,
                      y: 12,
                      scale: 0.96,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: 1,
                    }}
                    exit={{
                      opacity: 0,
                      y: 12,
                      scale: 0.96,
                    }}
                    transition={{
                      duration: 0.22,
                      ease: "easeOut",
                    }}
                  >
                    <div className="user-menu-header">
                      <div className="user-menu-badge">{userInitial}</div>

                      <div className="user-menu-userinfo">
                        <span className="user-menu-title">Signed in as</span>

                        <span className="user-menu-email">{userEmail}</span>
                      </div>
                    </div>

                    <div className="user-menu-items">
                      {isAdmin && (
                        <Link to="/admin" className="user-menu-item">
                          <ShieldCheck size={17} />
                          <span>Admin Panel</span>
                        </Link>
                      )}

                      <Link to="/dashboard" className="user-menu-item">
                        <LayoutDashboard size={17} />
                        <span>Dashboard</span>
                      </Link>

                      <Link to="/profile" className="user-menu-item">
                        <User size={17} />
                        <span>My Profile</span>
                      </Link>

                      <Link to="/jobs" className="user-menu-item">
                        <Briefcase size={17} />
                        <span>Browse Jobs</span>
                      </Link>
                    </div>

                    <button
                      type="button"
                      className="user-menu-item user-menu-item-danger"
                      onClick={handleSignOut}
                    >
                      <LogOut size={17} />
                      <span>Sign Out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            type="button"
            className="navbar-burger"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close Menu" : "Open Menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="mobile-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setMobileOpen(false)}
            />

            <motion.aside
              className="mobile-navigation"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{
                type: "spring",
                stiffness: 340,
                damping: 34,
              }}
            >
              <div className="mobile-navigation-inner">
                <div className="mobile-navigation-header">
                  <div className="mobile-brand">
                    <div className="brand-icon">
                      <Layers size={18} />
                    </div>

                    <div className="brand-copy">
                      <span className="brand-title">
                        Job
                        <span className="brand-accent">Finding</span>
                      </span>

                      <span className="brand-subtitle">Career Platform</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="mobile-close"
                    onClick={() => setMobileOpen(false)}
                  >
                    <X size={22} />
                  </button>
                </div>

                <nav className="mobile-links">
                  {navLinks.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`mobile-link ${
                        isActive(item.path) ? "active" : ""
                      } ${item.isCta ? "mobile-link-cta" : ""}`}
                      onClick={() => setMobileOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>

                {user ? (
                  <>
                    <div className="mobile-user-card">
                      <img src={userIcon} alt="" className="user-menu-avatar" />

                      <div>
                        <h4>{userEmail}</h4>

                        <p>Welcome back</p>
                      </div>
                    </div>

                    <div className="mobile-user-links">
                      {isAdmin && (
                        <Link
                          to="/admin"
                          className="mobile-link"
                          onClick={() => setMobileOpen(false)}
                        >
                          <ShieldCheck size={18} />
                          Admin Panel
                        </Link>
                      )}

                      <Link
                        to="/dashboard"
                        className="mobile-link"
                        onClick={() => setMobileOpen(false)}
                      >
                        <LayoutDashboard size={18} />
                        Dashboard
                      </Link>

                      <Link
                        to="/profile"
                        className="mobile-link"
                        onClick={() => setMobileOpen(false)}
                      >
                        <User size={18} />
                        My Profile
                      </Link>

                      <Link
                        to="/jobs"
                        className="mobile-link"
                        onClick={() => setMobileOpen(false)}
                      >
                        <Briefcase size={18} />
                        Browse Jobs
                      </Link>

                      <button
                        type="button"
                        className="mobile-link mobile-link-danger"
                        onClick={handleSignOut}
                      >
                        <LogOut size={18} />
                        Sign Out
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="mobile-auth-group">
                    <Link
                      to="/login"
                      className="mobile-link"
                      onClick={() => setMobileOpen(false)}
                    >
                      Sign In
                    </Link>

                    <Link
                      to="/register"
                      className="mobile-link mobile-link-cta"
                      onClick={() => setMobileOpen(false)}
                    >
                      Get Started
                    </Link>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
