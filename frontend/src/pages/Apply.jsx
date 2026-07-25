import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../AuthContext";
import { supabase } from "../supabaseClient";
import {
  ArrowLeft,
  Upload,
  FileText,
  X,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RotateCcw,
} from "lucide-react";

export default function Apply() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, getToken } = useAuth();
  const fileRef = useRef(null);

  const [job, setJob] = useState(null);
  const [jobLoading, setJobLoading] = useState(true);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [savedResume, setSavedResume] = useState(null);
  const [useExisting, setUseExisting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiUsed, setAiUsed] = useState(0);
  const AI_LIMIT = 3;
  const [aiError, setAiError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user]);

  useEffect(() => {
    if (!user?.email) return;
    const raw = user.email.split("@")[0].replace(/[._-]/g, " ");
    setName(raw.replace(/\b\w/g, (c) => c.toUpperCase()));
  }, [user]);

  useEffect(() => {
    fetch(`/api/jobs/${id}`)
      .then((r) => r.json())
      .then(setJob)
      .catch(() => setFormError("Could not load job."))
      .finally(() => setJobLoading(false));
  }, [id]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("user_profiles")
      .select("resume_path, resume_name, resume_size")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.resume_path) {
          setSavedResume(data);
          setUseExisting(true);
        }
      });
  }, [user]);

  const validateFile = (file) => {
    if (!file) return;
    if (file.type !== "application/pdf") {
      setFormError("Only PDF files accepted.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError("PDF must be under 5MB.");
      return;
    }
    setFormError("");
    setResumeFile(file);
    setUseExisting(false);
  };

  // File is always stored at {user_id}/resume.pdf — overwrites
  // the previous resume each time, so there is only ever one
  // file per user in storage.
  const uploadResume = async () => {
    if (!resumeFile || !user) throw new Error("No file");
    setUploading(true);
    setUploadPct(20);
    try {
      const filePath = `${user.id}/resume.pdf`;
      setUploadPct(50);
      const { error: upErr } = await supabase.storage
        .from("resumes")
        .upload(filePath, resumeFile, {
          contentType: "application/pdf",
          upsert: true,
        });
      if (upErr) throw upErr;
      setUploadPct(80);
      const { data: urlData } = supabase.storage
        .from("resumes")
        .getPublicUrl(filePath);
      await supabase.from("user_profiles").upsert(
        {
          user_id: user.id,
          resume_path: filePath,
          resume_name: resumeFile.name,
          resume_size: resumeFile.size,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
      setUploadPct(100);
      setSavedResume({ resume_path: filePath, resume_name: resumeFile.name });
      return { url: urlData.publicUrl, path: filePath };
    } finally {
      setUploading(false);
    }
  };

  const getSavedUrl = () => {
    if (!savedResume?.resume_path) return "";
    const { data } = supabase.storage
      .from("resumes")
      .getPublicUrl(savedResume.resume_path);
    return data.publicUrl;
  };

  // AI calls now send the real login token instead of a raw userId
  // in the request body. The backend reads the verified id from
  // this token — it no longer trusts anything the frontend claims.
  const generateCoverLetter = async () => {
    if (!job || !user || aiUsed >= AI_LIMIT) return;
    setAiLoading(true);
    setAiError("");
    try {
      const token = await getToken();
      const res = await fetch("/api/ai/cover-letter", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jobTitle: job.title,
          company: job.company,
          location: job.location,
          jobDescription: job.description,
          userName: name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Failed");
        return;
      }
      setMessage(data.coverLetter);
      setAiUsed(data.used);
    } catch {
      setAiError("Could not reach AI service.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!name.trim()) {
      setFormError("Enter your name.");
      return;
    }
    if (!useExisting && !resumeFile) {
      setFormError("Upload your resume PDF.");
      return;
    }
    if (useExisting && !savedResume?.resume_path) {
      setFormError("No saved resume found.");
      return;
    }
    setSubmitting(true);
    try {
      let resumeUrl = "",
        resumePath = "";
      if (!useExisting && resumeFile) {
        const up = await uploadResume();
        resumeUrl = up.url;
        resumePath = up.path;
      } else {
        resumeUrl = getSavedUrl();
        resumePath = savedResume.resume_path;
      }

      const token = await getToken();
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          job_id: id,
          job_title: job.title,
          name: name.trim(),
          resume_url: resumeUrl,
          resume_path: resumePath,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (res.status === 409) {
        setAlreadyApplied(true);
        return;
      }
      if (!res.ok) throw new Error(data.error || "Submission failed");
      setSuccess(true);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (alreadyApplied)
    return (
      <div className="apply-page">
        <div className="apply-container">
          <motion.div
            className="already-applied-card"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="already-applied-icon">
              <AlertCircle size={26} />
            </div>
            <h2>Already Applied</h2>
            <p>
              You have already applied for <strong>{job?.title}</strong>.
            </p>
            <p className="already-applied-sub">
              Visit your Dashboard to check the current status.
            </p>
            <div className="already-applied-actions">
              <Link
                to="/dashboard"
                className="submit-btn"
                style={{
                  textDecoration: "none",
                  display: "block",
                  textAlign: "center",
                }}
              >
                Go to Dashboard
              </Link>
              <button className="back-btn" onClick={() => navigate("/jobs")}>
                <ArrowLeft size={13} /> Browse Jobs
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );

  if (success)
    return (
      <div className="apply-page">
        <div className="apply-container">
          <motion.div
            className="success-card"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <div className="success-icon-circle">
              <CheckCircle2 size={26} />
            </div>
            <h2>Application Submitted!</h2>
            <p>
              Your application for <strong>{job?.title}</strong> at{" "}
              <strong>{job?.company}</strong> has been received. You will
              receive an email when the status changes.
            </p>
            <div className="success-actions">
              <Link to="/dashboard" className="success-btn-primary">
                View Dashboard
              </Link>
              <Link to="/jobs" className="success-btn-secondary">
                Browse More Jobs
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    );

  if (jobLoading) return <div className="loading">Loading job details...</div>;
  if (!job)
    return (
      <div className="apply-page">
        <div className="apply-container">
          <div className="error-message">Job not found.</div>
        </div>
      </div>
    );

  return (
    <div className="apply-page">
      <motion.div
        className="apply-container"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38 }}
      >
        <button className="back-btn" onClick={() => navigate(`/jobs/${id}`)}>
          <ArrowLeft size={13} /> Back to Job
        </button>

        <div className="apply-job-info">
          <h2>{job.title}</h2>
          <p>
            {job.company} · {job.location} · {job.type}
          </p>
        </div>

        <div className="apply-form-box">
          <h1>Submit Application</h1>
          <p>Complete the form below to apply for this position.</p>

          {formError && (
            <div className="error-message" style={{ marginBottom: "1rem" }}>
              {formError}
            </div>
          )}

          <form className="apply-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={user?.email || ""}
                readOnly
                className="input-readonly"
              />
              <span className="input-hint">
                Status updates will be sent to this address
              </span>
            </div>

            <div className="form-group">
              <label>Resume (PDF, max 5MB) *</label>

              {savedResume && (
                <div className="saved-resume-banner">
                  <label className="saved-resume-row">
                    <input
                      type="checkbox"
                      checked={useExisting}
                      onChange={(e) => {
                        setUseExisting(e.target.checked);
                        if (e.target.checked) setResumeFile(null);
                      }}
                    />
                    <FileText
                      size={15}
                      style={{ color: "var(--accent)", flexShrink: 0 }}
                    />
                    <div className="saved-resume-text">
                      <span className="saved-resume-title">
                        Use saved resume
                      </span>
                      <span className="saved-resume-subtitle">
                        {savedResume.resume_name}
                      </span>
                    </div>
                  </label>
                </div>
              )}

              {!useExisting && (
                <>
                  <div
                    className={
                      "resume-dropzone" +
                      (dragOver ? " drag-over" : "") +
                      (resumeFile ? " has-file" : "")
                    }
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      validateFile(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => fileRef.current?.click()}
                  >
                    <input
                      ref={fileRef}
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => validateFile(e.target.files?.[0])}
                      style={{ display: "none" }}
                    />
                    {resumeFile ? (
                      <div className="resume-file-row">
                        <FileText
                          size={18}
                          style={{ color: "var(--accent)", flexShrink: 0 }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p className="resume-file-name">{resumeFile.name}</p>
                          <p className="resume-file-meta">
                            {(resumeFile.size / 1024).toFixed(0)} KB · PDF
                          </p>
                        </div>
                        <button
                          type="button"
                          className="resume-remove-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setResumeFile(null);
                          }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="resume-drop-idle">
                        <Upload
                          size={22}
                          style={{
                            color: "var(--text-muted)",
                            marginBottom: "0.5rem",
                          }}
                        />
                        <p className="resume-drop-text">
                          Drag & drop PDF here, or <span>click to browse</span>
                        </p>
                        <p className="resume-drop-hint">PDF only · Max 5 MB</p>
                      </div>
                    )}
                  </div>

                  {uploading && (
                    <div className="upload-bar">
                      <div
                        className="upload-bar-fill"
                        style={{ width: `${uploadPct}%` }}
                      />
                    </div>
                  )}
                </>
              )}

              {useExisting && (
                <button
                  type="button"
                  className="replace-resume-link"
                  onClick={() => {
                    setUseExisting(false);
                    setResumeFile(null);
                  }}
                >
                  <RotateCcw size={12} /> Upload a different resume
                </button>
              )}
            </div>

            <div className="form-group">
              <div className="cover-label-row">
                <label>Cover Letter / Message</label>
                <div className="ai-btn-group">
                  {aiUsed > 0 && (
                    <span className="ai-uses-badge">
                      {aiUsed}/{AI_LIMIT} uses today
                    </span>
                  )}
                  <button
                    type="button"
                    className={"ai-btn" + (aiLoading ? " ai-btn-loading" : "")}
                    onClick={generateCoverLetter}
                    disabled={aiLoading || aiUsed >= AI_LIMIT}
                    title={
                      aiUsed >= AI_LIMIT
                        ? "Daily limit reached"
                        : "Generate with Gemini AI"
                    }
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 size={13} className="spin" /> Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles size={13} /> AI Generate
                      </>
                    )}
                  </button>
                </div>
              </div>

              {aiError && <p className="ai-error-note">{aiError}</p>}
              {aiUsed >= AI_LIMIT && (
                <p className="ai-limit-note">
                  Daily AI limit reached. You can still write your own message
                  below.
                </p>
              )}

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a cover letter or short message to the employer..."
                rows={6}
              />
            </div>

            <button
              type="submit"
              className="submit-btn"
              disabled={submitting || uploading}
            >
              {submitting || uploading ? (
                <>
                  <Loader2
                    size={15}
                    className="spin"
                    style={{ marginRight: "0.4rem" }}
                  />
                  {uploading
                    ? "Uploading Resume..."
                    : "Submitting Application..."}
                </>
              ) : (
                "Submit Application"
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
