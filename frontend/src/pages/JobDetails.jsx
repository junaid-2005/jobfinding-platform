import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  MapPin,
  Briefcase,
  Building2,
  Clock,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Users,
} from "lucide-react";
import { supabase } from "../supabaseClient";
import { useAuth } from "../AuthContext";
import JobCard from "../components/JobCard";
import SkeletonCard from "../components/SkeletonCard";

function timeAgo(d) {
  if (!d) return "";
  const diff = Math.floor((Date.now() - new Date(d)) / 86400000);
  if (diff === 0) return "Posted today";
  if (diff === 1) return "Posted yesterday";
  if (diff < 7) return `Posted ${diff} days ago`;
  const w = Math.floor(diff / 7);
  if (w < 4) return `Posted ${w} week${w > 1 ? "s" : ""} ago`;
  return `Posted ${Math.floor(diff / 30)} month${Math.floor(diff / 30) > 1 ? "s" : ""} ago`;
}

export default function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [relatedJobs, setRelatedJobs] = useState([]);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkId, setBookmarkId] = useState(null);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });

    fetch(`/api/jobs/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setJob(data);
        // Load related jobs of same type
        return supabase
          .from("jobs")
          .select("*")
          .eq("status", "active")
          .eq("type", data.type)
          .neq("id", id)
          .limit(3);
      })
      .then(({ data: related }) => setRelatedJobs(related || []))
      .catch(() => setError("Job not found or has been removed."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!user || !id) return;
    supabase
      .from("bookmarks")
      .select("id")
      .eq("user_id", user.id)
      .eq("job_id", id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setIsBookmarked(true);
          setBookmarkId(data.id);
        } else {
          setIsBookmarked(false);
          setBookmarkId(null);
        }
      });
  }, [user, id]);

  const toggleBookmark = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setBookmarkLoading(true);
    try {
      if (isBookmarked && bookmarkId) {
        await supabase.from("bookmarks").delete().eq("id", bookmarkId);
        setIsBookmarked(false);
        setBookmarkId(null);
      } else {
        const { data } = await supabase
          .from("bookmarks")
          .insert([
            {
              user_id: user.id,
              job_id: id,
              job_title: job.title,
              company: job.company,
              location: job.location,
              type: job.type || "Full Time",
            },
          ])
          .select()
          .single();
        if (data) {
          setIsBookmarked(true);
          setBookmarkId(data.id);
        }
      }
    } catch {
    } finally {
      setBookmarkLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="job-details-page">
        <div className="job-details-container">
          <div className="loading">Loading job details...</div>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="job-details-page">
        <div className="job-details-container">
          <button className="back-btn" onClick={() => navigate("/jobs")}>
            <ArrowLeft size={14} /> Back to Jobs
          </button>
          <div className="no-jobs">{error || "Job not found."}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="job-details-page">
      <motion.div
        className="job-details-container"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38 }}
      >
        <button className="back-btn" onClick={() => navigate("/jobs")}>
          <ArrowLeft size={14} /> Back to Jobs
        </button>

        <div className="job-details">
          {/* Header */}
          <div className="job-details-header">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <div style={{ flex: 1 }}>
                <h1>{job.title}</h1>
                <div className="job-details-company">
                  <Building2 size={16} />
                  {job.company}
                </div>
                <div className="job-details-meta">
                  <span className="job-details-meta-item">
                    <MapPin size={14} /> {job.location}
                  </span>
                  <span className="job-details-meta-item">
                    <Briefcase size={14} /> {job.type}
                  </span>
                  {job.applicant_count > 0 && (
                    <span className="job-details-meta-item">
                      <Users size={14} /> {job.applicant_count} applicant
                      {job.applicant_count !== 1 ? "s" : ""}
                    </span>
                  )}
                  <span className="job-details-meta-item">
                    <Clock size={14} /> {timeAgo(job.created_at)}
                  </span>
                </div>
              </div>

              {/* Bookmark */}
              <button
                className={
                  "job-card-bookmark" + (isBookmarked ? " bookmarked" : "")
                }
                onClick={toggleBookmark}
                disabled={bookmarkLoading}
                title={isBookmarked ? "Remove bookmark" : "Save job"}
                style={{ width: 40, height: 40, flexShrink: 0 }}
              >
                {isBookmarked ? (
                  <BookmarkCheck size={18} />
                ) : (
                  <Bookmark size={18} />
                )}
              </button>
            </div>

            {/* Type badge */}
            <span
              className="job-card-type-badge"
              style={{ marginTop: "1rem", display: "inline-block" }}
            >
              {job.type}
            </span>
          </div>

          {/* Description */}
          <div className="job-details-section">
            <h2>About this role</h2>
            <div className="job-full-description">{job.description}</div>
          </div>

          {/* Apply CTA */}
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            {user ? (
              <button
                className="apply-btn"
                onClick={() => navigate(`/apply/${job.id}`)}
              >
                Apply for this Role
              </button>
            ) : (
              <Link
                to="/login"
                className="apply-btn"
                style={{
                  textDecoration: "none",
                  display: "block",
                  textAlign: "center",
                }}
              >
                Sign in to Apply
              </Link>
            )}
          </div>
        </div>

        {/* Related jobs */}
        {relatedJobs.length > 0 && (
          <div style={{ marginTop: "2.5rem" }}>
            <h2
              style={{
                fontSize: "var(--text-xl)",
                fontWeight: 800,
                marginBottom: "1.25rem",
                letterSpacing: "-0.03em",
              }}
            >
              More {job.type} roles
            </h2>
            <div className="jobs-grid">
              {relatedJobs.map((rj, i) => (
                <motion.div
                  key={rj.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.07 }}
                >
                  <JobCard job={rj} />
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
