import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../AuthContext";
import { openApplicationResume } from "../lib/resume";
import {
  X,
  Eye,
  UserCheck,
  UserX,
  Trash2,
  ExternalLink,
  Mail,
  Briefcase,
  Calendar,
  FileText,
  BarChart2,
  ShieldAlert,
  Users,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const STATUS_COLORS = {
  Accepted: "#16a34a",
  Rejected: "#dc2626",
  Reviewed: "#0284c7",
  Pending: "#d97706",
};

export default function Admin() {
  const navigate = useNavigate();
  const { user, isAdmin, loading: authLoading, getAuthHeaders } = useAuth();

  const [activeTab, setActiveTab] = useState("jobs");
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [expandedCover, setExpandedCover] = useState(null); // track which app has expanded cover letter
  const [form, setForm] = useState({
    title: "",
    company: "",
    location: "",
    description: "",
    type: "Full Time",
  });
  const [editingJob, setEditingJob] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [filterType, setFilterType] = useState("All");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [noteModal, setNoteModal] = useState(null);
  const [noteText, setNoteText] = useState("");
  const [pendingStatus, setPendingStatus] = useState("");

  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) navigate("/");
  }, [authLoading, user, isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      fetchJobs();
      fetchApplications();
    }
  }, [isAdmin]);

  const showMsg = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(""), 3500);
  };

  const formatDate = (d) =>
    new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const authedFetch = async (url, options = {}) => {
    const headers = await getAuthHeaders();
    return fetch(url, {
      ...options,
      headers: { ...headers, ...(options.headers || {}) },
    });
  };

  const fetchJobs = async () => {
    try {
      const res = await fetch("/api/jobs?limit=100");
      const data = await res.json();
      setJobs(
        Array.isArray(data.jobs) ? data.jobs : Array.isArray(data) ? data : [],
      );
    } catch {
      setJobs([]);
    }
  };

  const fetchApplications = async () => {
    try {
      const res = await authedFetch("/api/applications");
      if (res.status === 403) {
        showMsg("Access denied.");
        return;
      }
      const data = await res.json();
      setApplications(Array.isArray(data) ? data : []);
    } catch {
      setApplications([]);
    }
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await authedFetch("/api/admin/users");
      if (res.status === 403) {
        showMsg("Access denied.");
        return;
      }
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const res = await authedFetch("/api/admin/analytics");
      const data = await res.json();
      if (res.ok) setAnalytics(data);
    } catch {
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    const { title, company, location, description, type } = form;
    if (!title || !company || !location || !description) {
      showMsg("All fields are required");
      return;
    }
    setLoading(true);
    try {
      const url = editingJob ? `/api/jobs/${editingJob.id}` : "/api/jobs";
      const method = editingJob ? "PUT" : "POST";
      const res = await authedFetch(url, {
        method,
        body: JSON.stringify({ title, company, location, description, type }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showMsg(editingJob ? "Job updated" : "Job added successfully");
      setForm({
        title: "",
        company: "",
        location: "",
        description: "",
        type: "Full Time",
      });
      setEditingJob(null);
      setShowForm(false);
      fetchJobs();
    } catch (err) {
      showMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteJob = async (id) => {
    if (!window.confirm("Delete this job permanently?")) return;
    setLoading(true);
    try {
      const res = await authedFetch(`/api/jobs/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      showMsg("Job deleted");
      fetchJobs();
    } catch {
      showMsg("Failed to delete");
    } finally {
      setLoading(false);
    }
  };

  const handleEditJob = (job) => {
    setEditingJob(job);
    setForm({
      title: job.title,
      company: job.company,
      location: job.location,
      description: job.description,
      type: job.type || "Full Time",
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openNoteModal = (app, status) => {
    setNoteModal(app);
    setPendingStatus(status);
    setNoteText(
      status === "Accepted"
        ? `Congratulations ${app.name}! Your application for the position of ${app.job_title} has been accepted. You have been shortlisted for the next stage. Our hiring team will contact you at your registered email within 2 to 3 business days. We look forward to speaking with you.`
        : status === "Rejected"
          ? `Dear ${app.name}, thank you for taking the time to apply for the ${app.job_title} position. After careful consideration, we regret to inform you that we will not be moving forward with your candidacy at this time. We appreciate your interest and encourage you to apply for future openings.`
          : `Dear ${app.name}, thank you for applying for the ${app.job_title} role. Your application is currently under review by our hiring team. We will reach out with an update as soon as a decision has been made. Thank you for your patience.`,
    );
  };

  const handleStatusUpdate = async () => {
    if (!noteModal) return;
    setUpdatingId(noteModal.id);
    try {
      const res = await authedFetch(
        `/api/applications/${noteModal.id}/status`,
        {
          method: "PUT",
          body: JSON.stringify({ status: pendingStatus, admin_note: noteText }),
        },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to update status");
      }
      showMsg(`Status updated to ${pendingStatus}`);
      setNoteModal(null);
      fetchApplications();
    } catch (err) {
      showMsg(err.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteApplication = async (id) => {
    if (!window.confirm("Delete this application permanently?")) return;
    try {
      const res = await authedFetch(`/api/applications/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      showMsg("Application deleted");
      fetchApplications();
    } catch {
      showMsg("Failed to delete");
    }
  };

  // Mirrors the server rules (the server enforces them; this only explains them).
  const reviewBlockReason = (app) =>
    app.user_id === user?.id
      ? "You cannot review your own application"
      : app.status === "Accepted" || app.status === "Rejected"
        ? `Already ${app.status}: a final decision cannot be changed`
        : "";

  const filteredJobs =
    filterType === "All"
      ? jobs
      : jobs.filter((j) => (j.type || "Full Time") === filterType);

  if (authLoading)
    return <div className="page-loading">Checking access...</div>;

  if (!user || !isAdmin) {
    return (
      <div className="admin-access-denied">
        <div className="admin-access-denied__card">
          <ShieldAlert
            size={32}
            style={{ color: "var(--accent)", marginBottom: "1rem" }}
          />
          <h1>Access Restricted</h1>
          <p>This page is only available to the site administrator.</p>
          <Link to="/" className="back-to-home">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      {/* Status update modal */}
      <AnimatePresence>
        {noteModal && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setNoteModal(null)}
          >
            <motion.div
              className="modal-box"
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3>
                  {pendingStatus === "Accepted"
                    ? "Accept Application"
                    : pendingStatus === "Rejected"
                      ? "Reject Application"
                      : "Mark as Reviewed"}
                </h3>
                <button
                  className="modal-close"
                  onClick={() => setNoteModal(null)}
                >
                  <X size={17} />
                </button>
              </div>
              <div className="modal-body">
                <p className="modal-applicant">
                  Sending to: <strong>{noteModal.name}</strong>
                  <span
                    style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}
                  >
                    {" "}
                    — {noteModal.job_title}
                  </span>
                </p>
                <label className="modal-label">Message to applicant</label>
                <textarea
                  className="modal-textarea"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={6}
                />
              </div>
              <div className="modal-footer">
                <button
                  className="modal-cancel"
                  onClick={() => setNoteModal(null)}
                >
                  Cancel
                </button>
                <button
                  className={
                    "modal-confirm " +
                    (pendingStatus === "Accepted"
                      ? "confirm-accept"
                      : pendingStatus === "Rejected"
                        ? "confirm-reject"
                        : "confirm-review")
                  }
                  onClick={handleStatusUpdate}
                  disabled={updatingId === noteModal.id}
                >
                  {updatingId === noteModal.id
                    ? "Updating..."
                    : `Confirm ${pendingStatus}`}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="admin-header">
        <div className="admin-header-content">
          <div>
            <h1>Admin Dashboard</h1>
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.845rem",
                margin: 0,
              }}
            >
              Signed in as {user?.email}
            </p>
          </div>
        </div>
      </div>

      <div className="admin-container">
        {message && (
          <div className="success-msg" style={{ marginBottom: "1.25rem" }}>
            {message}
          </div>
        )}

        {/* Tabs */}
        <div className="admin-tabs">
          {[
            { key: "jobs", label: "Jobs", icon: <Briefcase size={14} /> },
            {
              key: "applications",
              label: "Applications",
              icon: <FileText size={14} />,
              count: applications.length,
            },
            {
              key: "users",
              label: "Users",
              icon: <Users size={14} />,
              count: users.length,
            },
            {
              key: "analytics",
              label: "Analytics",
              icon: <BarChart2 size={14} />,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              className={"admin-tab" + (activeTab === tab.key ? " active" : "")}
              onClick={() => {
                setActiveTab(tab.key);
                if (tab.key === "applications") fetchApplications();
                if (tab.key === "users") fetchUsers();
                if (tab.key === "analytics") fetchAnalytics();
              }}
            >
              {tab.icon}
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && ` (${tab.count})`}
            </button>
          ))}
        </div>

        {/* JOBS TAB */}
        {activeTab === "jobs" && (
          <div>
            <div className="admin-controls">
              <button
                className="add-job-toggle-btn"
                onClick={() => {
                  if (showForm && editingJob) {
                    setEditingJob(null);
                    setForm({
                      title: "",
                      company: "",
                      location: "",
                      description: "",
                      type: "Full Time",
                    });
                  }
                  setShowForm(!showForm);
                }}
              >
                {showForm ? "Cancel" : "+ Add New Job"}
              </button>
              <div className="admin-filter">
                {["All", "Full Time", "Part Time", "Remote", "Internship"].map(
                  (t) => (
                    <button
                      key={t}
                      className={
                        "filter-btn" + (filterType === t ? " active" : "")
                      }
                      onClick={() => setFilterType(t)}
                    >
                      {t}
                    </button>
                  ),
                )}
              </div>
            </div>

            {showForm && (
              <div className="admin-form-section">
                <h2>{editingJob ? "Edit Job" : "Add New Job"}</h2>
                <form className="admin-form" onSubmit={handleJobSubmit}>
                  <div className="form-group">
                    <label>Job Title</label>
                    <input
                      type="text"
                      placeholder="e.g. Senior React Developer"
                      value={form.title}
                      onChange={(e) =>
                        setForm({ ...form, title: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Company</label>
                    <input
                      type="text"
                      placeholder="e.g. TechNova Solutions"
                      value={form.company}
                      onChange={(e) =>
                        setForm({ ...form, company: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Location</label>
                    <input
                      type="text"
                      placeholder="e.g. Bangalore, India or Remote"
                      value={form.location}
                      onChange={(e) =>
                        setForm({ ...form, location: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Job Type</label>
                    <select
                      value={form.type}
                      onChange={(e) =>
                        setForm({ ...form, type: e.target.value })
                      }
                      className="admin-select"
                    >
                      <option value="Full Time">Full Time</option>
                      <option value="Part Time">Part Time</option>
                      <option value="Remote">Remote</option>
                      <option value="Internship">Internship</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      placeholder="Full job description, responsibilities, requirements..."
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                      rows={8}
                      required
                    />
                  </div>
                  <button
                    className="submit-btn"
                    type="submit"
                    disabled={loading}
                  >
                    {loading
                      ? "Saving..."
                      : editingJob
                        ? "Update Job"
                        : "Add Job"}
                  </button>
                </form>
              </div>
            )}

            <div className="admin-jobs-section">
              <h2>
                {filterType === "All" ? "All Jobs" : filterType + " Jobs"} (
                {filteredJobs.length})
              </h2>
              {filteredJobs.length === 0 ? (
                <div className="no-jobs">No jobs found</div>
              ) : (
                <div className="admin-jobs-list">
                  {filteredJobs.map((job) => (
                    <div className="admin-job-item" key={job.id}>
                      <div className="admin-job-info">
                        <h3>{job.title}</h3>
                        <p className="company">
                          {job.company} · {job.location}
                        </p>
                        <div className="admin-job-meta">
                          {job.type && (
                            <span className="admin-job-type">{job.type}</span>
                          )}
                          {job.created_at && (
                            <span className="admin-job-date">
                              <Calendar
                                size={11}
                                style={{ marginRight: "0.2rem" }}
                              />
                              {formatDate(job.created_at)}
                            </span>
                          )}
                        </div>
                        <p className="description">
                          {job.description?.slice(0, 200)}...
                        </p>
                      </div>
                      <div className="admin-job-btns">
                        <button
                          className="edit-btn"
                          onClick={() => handleEditJob(job)}
                          disabled={loading}
                        >
                          Edit
                        </button>
                        <button
                          className="delete-btn"
                          onClick={() => handleDeleteJob(job.id)}
                          disabled={loading}
                        >
                          <Trash2
                            size={13}
                            style={{ marginRight: "0.22rem" }}
                          />{" "}
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* APPLICATIONS TAB */}
        {activeTab === "applications" && (
          <div className="admin-jobs-section">
            <h2>All Applications ({applications.length})</h2>
            {applications.length === 0 ? (
              <div className="no-jobs">No applications yet</div>
            ) : (
              <div className="admin-apps-list">
                {applications.map((app) => (
                  <div className="admin-app-card" key={app.id}>
                    <div className="admin-app-top">
                      <div className="admin-app-info">
                        <h3 className="admin-app-name">{app.name}</h3>
                        <p className="admin-app-email">
                          <Mail size={11} style={{ marginRight: "0.22rem" }} />
                          {app.email}
                        </p>
                      </div>
                      <span
                        className={
                          "admin-app-status " +
                          (app.status === "Accepted"
                            ? "status-accepted"
                            : app.status === "Rejected"
                              ? "status-rejected"
                              : app.status === "Reviewed"
                                ? "status-reviewed"
                                : "status-pending")
                        }
                      >
                        {app.status || "Pending"}
                      </span>
                    </div>

                    <div className="admin-app-body">
                      <div className="admin-app-row">
                        <span className="admin-app-label">Job Applied</span>
                        <span className="admin-app-value">{app.job_title}</span>
                      </div>
                      <div className="admin-app-row">
                        <span className="admin-app-label">Applied On</span>
                        <span className="admin-app-value">
                          {formatDate(app.created_at)}
                        </span>
                      </div>

                      {(app.resume_path || app.resume_url) && (
                        <div className="admin-app-row">
                          <span className="admin-app-label">Resume</span>
                          <a
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              openApplicationResume(app.id, getAuthHeaders);
                            }}
                            className="admin-resume-link"
                          >
                            <ExternalLink
                              size={12}
                              style={{ marginRight: "0.22rem" }}
                            />{" "}
                            View PDF
                          </a>
                        </div>
                      )}

                      {/* COVER LETTER — expandable, full text readable */}
                      {app.message && (
                        <div className="admin-app-row admin-app-row--cover">
                          <span className="admin-app-label">Cover Letter</span>
                          <div className="admin-cover-letter">
                            <p
                              className={`admin-cover-text${expandedCover === app.id ? " admin-cover-text--expanded" : ""}`}
                            >
                              {app.message}
                            </p>
                            {app.message.length > 180 && (
                              <button
                                className="admin-cover-toggle"
                                onClick={() =>
                                  setExpandedCover(
                                    expandedCover === app.id ? null : app.id,
                                  )
                                }
                              >
                                {expandedCover === app.id ? (
                                  <>
                                    <ChevronUp size={13} /> Show less
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown size={13} /> Read full cover
                                    letter
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {app.admin_note && (
                        <div className="admin-app-row">
                          <span className="admin-app-label">Note Sent</span>
                          <span className="admin-app-value admin-note-preview">
                            {app.admin_note.slice(0, 120)}...
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="admin-app-actions">
                      <div className="admin-status-btns">
                        <button
                          className={
                            "admin-status-btn btn-review" +
                            (app.status === "Reviewed" ? " active" : "")
                          }
                          onClick={() => openNoteModal(app, "Reviewed")}
                          disabled={updatingId === app.id || !!reviewBlockReason(app)}
                          title={reviewBlockReason(app)}
                        >
                          <Eye size={12} style={{ marginRight: "0.22rem" }} />{" "}
                          Reviewed
                        </button>
                        <button
                          className={
                            "admin-status-btn btn-accept" +
                            (app.status === "Accepted" ? " active" : "")
                          }
                          onClick={() => openNoteModal(app, "Accepted")}
                          disabled={updatingId === app.id || !!reviewBlockReason(app)}
                          title={reviewBlockReason(app)}
                        >
                          <UserCheck
                            size={12}
                            style={{ marginRight: "0.22rem" }}
                          />{" "}
                          Accept
                        </button>
                        <button
                          className={
                            "admin-status-btn btn-reject" +
                            (app.status === "Rejected" ? " active" : "")
                          }
                          onClick={() => openNoteModal(app, "Rejected")}
                          disabled={updatingId === app.id || !!reviewBlockReason(app)}
                          title={reviewBlockReason(app)}
                        >
                          <UserX size={12} style={{ marginRight: "0.22rem" }} />{" "}
                          Reject
                        </button>
                      </div>
                      <button
                        className="admin-delete-app-btn"
                        onClick={() => handleDeleteApplication(app.id)}
                      >
                        <Trash2 size={12} style={{ marginRight: "0.22rem" }} />{" "}
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* USERS TAB */}
        {activeTab === "users" && (
          <div className="admin-jobs-section">
            <h2>Registered Users ({users.length})</h2>
            {usersLoading ? (
              <div className="loading">Loading users...</div>
            ) : users.length === 0 ? (
              <div className="no-jobs">No registered users found.</div>
            ) : (
              <div className="admin-jobs-list">
                {users.map((u) => (
                  <div className="admin-job-item" key={u.id}>
                    <div className="admin-job-info">
                      <h3 style={{ fontSize: "0.95rem" }}>{u.email}</h3>
                      <div className="admin-job-meta">
                        {u.is_admin && (
                          <span className="admin-job-type">Administrator</span>
                        )}
                        <span className="admin-job-date">
                          <Calendar
                            size={11}
                            style={{ marginRight: "0.2rem" }}
                          />
                          Joined {formatDate(u.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ANALYTICS TAB */}
        {activeTab === "analytics" && (
          <div className="admin-analytics">
            {analyticsLoading ? (
              <div className="loading">Loading analytics...</div>
            ) : !analytics ? (
              <div className="no-jobs">No data available yet</div>
            ) : (
              <>
                <div className="analytics-summary">
                  <div className="analytics-card">
                    <span className="analytics-num">
                      {analytics.totalApplications}
                    </span>
                    <span className="analytics-label">Total Applications</span>
                  </div>
                  {analytics.statusData?.map((s) => (
                    <div className="analytics-card" key={s.name}>
                      <span
                        className="analytics-num"
                        style={{
                          color: STATUS_COLORS[s.name] || "var(--accent)",
                        }}
                      >
                        {s.value}
                      </span>
                      <span className="analytics-label">{s.name}</span>
                    </div>
                  ))}
                </div>

                {analytics.topJobs?.length > 0 && (
                  <div className="analytics-chart-box">
                    <h3>Applications per Job (Top 8)</h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart
                        data={analytics.topJobs}
                        margin={{ top: 10, right: 20, left: 0, bottom: 70 }}
                      >
                        <XAxis
                          dataKey="title"
                          tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                          angle={-35}
                          textAnchor="end"
                          interval={0}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                          allowDecimals={false}
                        />
                        <Tooltip
                          contentStyle={{
                            background: "var(--card-bg)",
                            border: "1px solid var(--border)",
                            borderRadius: 8,
                            fontSize: 13,
                          }}
                        />
                        <Bar
                          dataKey="count"
                          fill="var(--accent)"
                          radius={[4, 4, 0, 0]}
                          name="Applications"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {analytics.statusData?.some((s) => s.value > 0) && (
                  <div className="analytics-chart-box">
                    <h3>Application Status Breakdown</h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={analytics.statusData.filter((s) => s.value > 0)}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          innerRadius={45}
                          paddingAngle={3}
                        >
                          {analytics.statusData
                            .filter((s) => s.value > 0)
                            .map((entry, i) => (
                              <Cell
                                key={i}
                                fill={
                                  STATUS_COLORS[entry.name] ||
                                  "var(--text-muted)"
                                }
                              />
                            ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            background: "var(--card-bg)",
                            border: "1px solid var(--border)",
                            borderRadius: 8,
                          }}
                        />
                        <Legend
                          wrapperStyle={{
                            fontSize: 13,
                            color: "var(--text-muted)",
                            paddingTop: "1rem",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
