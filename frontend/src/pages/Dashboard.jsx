import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { supabase } from "../supabaseClient";
import { motion, AnimatePresence } from "framer-motion";
import {
  PartyPopper,
  ClipboardList,
  Eye,
  Clock,
  Trash2,
  ChevronRight,
  Briefcase,
  Bookmark,
  BookmarkX,
  FileText,
  ExternalLink,
} from "lucide-react";

export default function Dashboard() {
  const { user, getAuthHeaders } = useAuth();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [resume, setResume] = useState(null);
  const [activeTab, setActiveTab] = useState("applications");
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    fetchApplications();
    fetchBookmarks();
    fetchResume();
  }, [user]);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/applications/mine", { headers });
      const data = await res.json();
      setApplications(Array.isArray(data) ? data : []);
    } catch {
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchBookmarks = async () => {
    try {
      const { data } = await supabase
        .from("bookmarks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setBookmarks(data || []);
    } catch {}
  };

  const fetchResume = async () => {
    try {
      const { data } = await supabase
        .from("user_profiles")
        .select("resume_path, resume_name, resume_size, updated_at")
        .eq("user_id", user.id)
        .maybeSingle();
      setResume(data);
    } catch {}
  };

  const getResumeUrl = () => {
    if (!resume?.resume_path) return "";
    const { data } = supabase.storage
      .from("resumes")
      .getPublicUrl(resume.resume_path);
    return data.publicUrl;
  };

  const formatSize = (bytes) => {
    if (!bytes) return "";
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const removeBookmark = async (id) => {
    await supabase.from("bookmarks").delete().eq("id", id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleDeleteApp = async (id) => {
    if (!window.confirm("Remove this from your history?")) return;
    try {
      const headers = await getAuthHeaders();
      await fetch(`/api/applications/${id}/hide`, {
        method: "PUT",
        headers,
      });
      setApplications((prev) => prev.filter((a) => a.id !== id));
      if (selectedApp?.id === id) setSelectedApp(null);
    } catch {}
  };

  const formatDate = (d) =>
    new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const statusClass = (s) =>
    ({
      Accepted: "status-accepted",
      Rejected: "status-rejected",
      Reviewed: "status-reviewed",
    })[s] || "status-pending";

  const notifClass = (s) =>
    ({
      Accepted: "notif-accepted",
      Rejected: "notif-rejected",
      Reviewed: "notif-reviewed",
    })[s] || "notif-pending";

  const getIcon = (s) => {
    if (s === "Accepted") return <PartyPopper size={18} />;
    if (s === "Rejected") return <ClipboardList size={18} />;
    if (s === "Reviewed") return <Eye size={18} />;
    return <Clock size={18} />;
  };

  if (!user) return null;

  const accepted = applications.filter((a) => a.status === "Accepted").length;
  const pending = applications.filter(
    (a) => !a.status || a.status === "Pending",
  ).length;
  const reviewed = applications.filter((a) => a.status === "Reviewed").length;

  return (
    <div className="dashboard-page">
      <AnimatePresence>
        {selectedApp && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedApp(null)}
          >
            <motion.div
              className={"notif-modal " + notifClass(selectedApp.status)}
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="notif-modal-icon-wrapper">
                {getIcon(selectedApp.status)}
              </div>
              <h3 className="notif-modal-title">
                {selectedApp.status === "Accepted"
                  ? "Congratulations"
                  : selectedApp.status === "Rejected"
                    ? "Application Update"
                    : selectedApp.status === "Reviewed"
                      ? "Under Review"
                      : "Application Pending"}
              </h3>
              <p className="notif-modal-job">{selectedApp.job_title}</p>
              <p className="notif-modal-message">
                {selectedApp.admin_note ||
                  (selectedApp.status === "Accepted"
                    ? "Your application has been accepted. The team will reach out soon."
                    : selectedApp.status === "Rejected"
                      ? "Thank you for applying. This position has been filled."
                      : selectedApp.status === "Reviewed"
                        ? "Your application is currently under review."
                        : "Your application is awaiting review by the hiring team.")}
              </p>
              <p className="notif-modal-date">
                Applied {formatDate(selectedApp.created_at)}
              </p>
              <button
                className="notif-modal-close"
                onClick={() => setSelectedApp(null)}
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="dashboard-header"
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36 }}
      >
        <div className="dashboard-header-inner">
          <div className="dashboard-header-text">
            <h1>My Dashboard</h1>
            <p className="dashboard-email">{user.email}</p>
          </div>
          <Link to="/jobs" className="dashboard-browse-btn">
            <Briefcase size={14} style={{ marginRight: "0.35rem" }} />
            Browse Jobs
          </Link>
        </div>
      </motion.div>

      <div className="dashboard-container">
        <motion.div
          className="dashboard-stats"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.07 }}
        >
          {[
            { num: applications.length, label: "Applied" },
            { num: pending, label: "Pending" },
            { num: reviewed, label: "Reviewed" },
            { num: accepted, label: "Accepted", accent: true },
            { num: bookmarks.length, label: "Saved" },
          ].map((s, i) => (
            <div
              key={i}
              className={"dashboard-stat-card" + (s.accent ? " accent" : "")}
            >
              <span className="dashboard-stat-num">{s.num}</span>
              <span className="dashboard-stat-label">{s.label}</span>
            </div>
          ))}
        </motion.div>

        <motion.div
          className="dashboard-resume-card"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.12 }}
        >
          <div className="dashboard-resume-header">
            <div className="dashboard-resume-icon">
              <FileText size={16} />
            </div>
            <div>
              <h3>Your Resume</h3>
              <p>
                {resume?.resume_path
                  ? "Saved and ready to reuse on applications"
                  : "No resume uploaded yet"}
              </p>
            </div>
          </div>
          {resume?.resume_path ? (
            <div className="dashboard-resume-info">
              <div className="dashboard-resume-file">
                <FileText
                  size={15}
                  style={{ color: "var(--accent)", flexShrink: 0 }}
                />
                <div>
                  <span className="dashboard-resume-filename">
                    {resume.resume_name || "resume.pdf"}
                  </span>
                  <span className="dashboard-resume-meta">
                    {resume.resume_size ? formatSize(resume.resume_size) : ""}
                    {resume.updated_at
                      ? ` · Updated ${formatDate(resume.updated_at)}`
                      : ""}
                  </span>
                </div>
              </div>
              <a
                href={getResumeUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="dashboard-resume-view"
              >
                <ExternalLink size={13} style={{ marginRight: "0.25rem" }} />
                View PDF
              </a>
            </div>
          ) : (
            <div className="dashboard-resume-empty">
              <p>
                Upload a resume when you apply. It will be saved here for reuse
                on future applications.
              </p>
              <Link to="/jobs" className="dashboard-resume-cta">
                Browse Jobs to Apply
              </Link>
            </div>
          )}
        </motion.div>

        <div className="dashboard-tabs">
          <button
            className={
              "dashboard-tab" + (activeTab === "applications" ? " active" : "")
            }
            onClick={() => setActiveTab("applications")}
          >
            <ClipboardList size={13} style={{ marginRight: "0.28rem" }} />
            Applications ({applications.length})
          </button>
          <button
            className={
              "dashboard-tab" + (activeTab === "saved" ? " active" : "")
            }
            onClick={() => setActiveTab("saved")}
          >
            <Bookmark size={13} style={{ marginRight: "0.28rem" }} />
            Saved Jobs ({bookmarks.length})
          </button>
        </div>

        {activeTab === "applications" && (
          <motion.div
            className="dashboard-section"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {loading && <div className="loading">Loading applications...</div>}

            {!loading && applications.length === 0 && (
              <div className="dashboard-empty">
                <div className="dashboard-empty-icon-wrapper">
                  <ClipboardList size={26} />
                </div>
                <h3>No applications yet</h3>
                <p>Browse jobs and apply to get started.</p>
                <Link
                  to="/jobs"
                  className="dashboard-browse-btn"
                  style={{ display: "inline-flex", marginTop: "1rem" }}
                >
                  Browse Jobs
                </Link>
              </div>
            )}

            {!loading && applications.length > 0 && (
              <div className="dashboard-apps-grid">
                {applications.map((app, i) => (
                  <motion.div
                    key={app.id}
                    className={"dashboard-app-row " + notifClass(app.status)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.26, delay: i * 0.04 }}
                  >
                    <div className="dashboard-app-left">
                      <div className="dashboard-app-icon">
                        {getIcon(app.status)}
                      </div>
                      <div className="dashboard-app-details">
                        <h4 className="dashboard-app-title">{app.job_title}</h4>
                        <p className="dashboard-date">
                          {formatDate(app.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="dashboard-app-right-actions">
                      <span
                        className={
                          "dashboard-status " + statusClass(app.status)
                        }
                      >
                        {app.status || "Pending"}
                      </span>
                      <button
                        className="dashboard-view-btn"
                        onClick={() => setSelectedApp(app)}
                      >
                        <ChevronRight size={13} /> Details
                      </button>
                      <button
                        className="dashboard-delete-btn"
                        onClick={() => handleDeleteApp(app.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === "saved" && (
          <motion.div
            className="dashboard-section"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {bookmarks.length === 0 ? (
              <div className="dashboard-empty">
                <div className="dashboard-empty-icon-wrapper">
                  <Bookmark size={26} />
                </div>
                <h3>No saved jobs yet</h3>
                <p>Click the bookmark icon on any job card to save it here.</p>
                <Link
                  to="/jobs"
                  className="dashboard-browse-btn"
                  style={{ display: "inline-flex", marginTop: "1rem" }}
                >
                  Browse Jobs
                </Link>
              </div>
            ) : (
              <div className="dashboard-apps-grid">
                {bookmarks.map((b, i) => (
                  <motion.div
                    key={b.id}
                    className="dashboard-saved-row"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.26, delay: i * 0.04 }}
                  >
                    <div className="dashboard-app-left">
                      <div className="dashboard-app-icon saved-icon">
                        <Bookmark size={17} />
                      </div>
                      <div className="dashboard-app-details">
                        <h4 className="dashboard-app-title">{b.job_title}</h4>
                        <p className="dashboard-date">
                          {b.company} · {b.location}
                        </p>
                        {b.type && (
                          <span className="saved-job-type-tag">{b.type}</span>
                        )}
                      </div>
                    </div>
                    <div className="dashboard-app-right-actions">
                      <button
                        className="dashboard-view-btn"
                        onClick={() => navigate(`/apply/${b.job_id}`)}
                      >
                        Apply Now
                      </button>
                      <button
                        className="dashboard-delete-btn"
                        onClick={() => removeBookmark(b.id)}
                      >
                        <BookmarkX size={13} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
