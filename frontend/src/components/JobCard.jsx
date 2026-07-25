import { Link } from "react-router-dom";
import { MapPin, Briefcase, Clock } from "lucide-react";

function timeAgo(dateStr) {
  const date = new Date(dateStr);
  const diffMs = Date.now() - date.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 7) return `Posted ${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `Posted ${weeks} week${weeks > 1 ? "s" : ""} ago`;
  const months = Math.floor(days / 30);
  return `Posted ${months} month${months > 1 ? "s" : ""} ago`;
}

function excerpt(text, maxLength = 110) {
  if (!text) return "";
  const cleaned = text.replace(/^(About [^.]+\.?\s*)/i, "");
  return cleaned.length > maxLength
    ? cleaned.slice(0, maxLength).trim() + "…"
    : cleaned;
}

export default function JobCard({ job }) {
  return (
    <Link to={`/jobs/${job.id}`} className="job-card">
      <div className="job-card__top">
        <div className="job-card__company-mark" aria-hidden="true">
          {job.company?.charAt(0)?.toUpperCase() || "?"}
        </div>
        <div className="job-card__type-tag">{job.type}</div>
      </div>

      <h3 className="job-card__title">{job.title}</h3>
      <p className="job-card__company">{job.company}</p>

      <div className="job-card__meta">
        <span className="job-card__meta-item">
          <MapPin size={14} />
          {job.location}
        </span>
        <span className="job-card__meta-item">
          <Briefcase size={14} />
          {job.type}
        </span>
      </div>

      <p className="job-card__excerpt">{excerpt(job.description)}</p>

      <div className="job-card__footer">
        <span className="job-card__posted">
          <Clock size={13} />
          {timeAgo(job.created_at)}
        </span>
        <span className="job-card__view">View role</span>
      </div>
    </Link>
  );
}