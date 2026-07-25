import { useEffect, useState, useRef } from "react"
import { useNavigate, Link } from "react-router-dom"
import { motion } from "framer-motion"
import { useAuth } from "../AuthContext"
import { supabase } from "../supabaseClient"
import {
  User, FileText, Upload, ExternalLink,
  RotateCcw, CheckCircle2, Loader2, X
} from "lucide-react"

export default function Profile() {
  const { user }  = useAuth()
  const navigate  = useNavigate()
  const fileRef   = useRef(null)

  const [profile,       setProfile]       = useState(null)
  const [loading,       setLoading]       = useState(true)
  const [resumeFile,    setResumeFile]    = useState(null)
  const [uploading,     setUploading]     = useState(false)
  const [uploadPct,     setUploadPct]     = useState(0)
  const [uploadSuccess, setUploadSuccess] = useState(false)
  const [error,         setError]         = useState("")

  useEffect(() => {
    if (!user) { navigate("/login"); return }
    loadProfile()
  }, [user])

  const loadProfile = async () => {
    try {
      const { data } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle()
      setProfile(data)
    } catch {
      setError("Failed to load profile")
    } finally {
      setLoading(false)
    }
  }

  const getResumeUrl = () => {
    if (!profile?.resume_path) return ""
    const { data } = supabase.storage.from("resumes").getPublicUrl(profile.resume_path)
    return data.publicUrl
  }

  const validateFile = (file) => {
    if (!file) return
    if (file.type !== "application/pdf") { setError("Only PDF files accepted."); return }
    if (file.size > 5 * 1024 * 1024) { setError("PDF must be under 5MB."); return }
    setError("")
    setResumeFile(file)
  }

  const handleUpload = async () => {
    if (!resumeFile || !user) return
    setUploading(true)
    setUploadPct(20)
    setUploadSuccess(false)
    try {
      const filePath = `${user.id}/resume.pdf`
      setUploadPct(50)
      const { error: upErr } = await supabase.storage
        .from("resumes")
        .upload(filePath, resumeFile, { contentType: "application/pdf", upsert: true })
      if (upErr) throw upErr

      setUploadPct(90)

      await supabase.from("user_profiles").upsert(
        {
          user_id:     user.id,
          resume_path: filePath,
          resume_name: resumeFile.name,
          resume_size: resumeFile.size,
          updated_at:  new Date().toISOString()
        },
        { onConflict: "user_id" }
      )

      setUploadPct(100)
      setUploadSuccess(true)
      setResumeFile(null)
      await loadProfile()
    } catch (err) {
      setError("Upload failed: " + err.message)
    } finally {
      setUploading(false)
    }
  }

  const formatDate = (d) =>
    new Date(d).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric"
    })

  const formatSize = (bytes) => {
    if (!bytes) return ""
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  if (loading) return <div className="loading">Loading profile...</div>

  return (
    <div className="profile-page">
      <motion.div
        className="profile-container"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38 }}
      >
        {/* Header */}
        <div className="profile-header-card">
          <div className="profile-avatar">
            {user?.email?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="profile-header-info">
            <h1>{user?.email?.split("@")[0] || "User"}</h1>
            <p className="profile-email">{user?.email}</p>
            <span className="profile-badge">Active Member</span>
          </div>
        </div>

        {error && (
          <div className="error-message" style={{ marginBottom: "1rem" }}>
            {error}
          </div>
        )}

        {/* Resume section */}
        <div className="profile-section">
          <div className="profile-section-header">
            <FileText size={18} style={{ color: "var(--accent)" }} />
            <h2>Resume</h2>
          </div>

          {/* Current resume */}
          {profile?.resume_path ? (
            <div className="profile-resume-card">
              <div className="profile-resume-info">
                <FileText size={20} style={{ color: "var(--accent)", flexShrink: 0 }} />
                <div>
                  <p className="profile-resume-name">{profile.resume_name || "resume.pdf"}</p>
                  <p className="profile-resume-meta">
                    {profile.resume_size ? formatSize(profile.resume_size) : ""}
                    {profile.updated_at ? ` · Updated ${formatDate(profile.updated_at)}` : ""}
                  </p>
                </div>
              </div>

              {/* FIXED HERE */}
              <a
                href={getResumeUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="profile-resume-view-btn"
              >
                <ExternalLink size={14} style={{ marginRight: "0.3rem" }} />
                View PDF
              </a>
            </div>
          ) : (
            <div className="profile-resume-empty">
              <FileText size={24} style={{ color: "var(--text-muted)", marginBottom: "0.5rem" }} />
              <p>No resume uploaded yet.</p>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Upload your resume to speed up future applications.
              </p>
            </div>
          )}

          {/* Upload section unchanged */}
          <div className="profile-upload-section">
            <p className="profile-upload-label">
              {profile?.resume_path ? "Replace resume" : "Upload resume"}
            </p>

            {resumeFile ? (
              <div className="profile-file-selected">
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flex: 1 }}>
                  <FileText size={16} style={{ color: "var(--accent)", flexShrink: 0 }} />
                  <div>
                    <p style={{ fontSize: "0.845rem", fontWeight: 600, margin: 0 }}>
                      {resumeFile.name}
                    </p>
                    <p style={{ fontSize: "0.74rem", color: "var(--text-muted)", margin: 0 }}>
                      {formatSize(resumeFile.size)} · PDF
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button onClick={() => setResumeFile(null)}>
                    <X size={13} />
                  </button>
                  <button onClick={handleUpload} disabled={uploading}>
                    Upload
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="profile-drop-zone"
                onClick={() => fileRef.current?.click()}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => validateFile(e.target.files?.[0])}
                  style={{ display: "none" }}
                />
                <Upload size={18} />
                <p>Click or drag PDF</p>
              </div>
            )}

            {uploading && (
              <div className="upload-bar">
                <div className="upload-bar-fill" style={{ width: `${uploadPct}%` }} />
              </div>
            )}

            {uploadSuccess && (
              <div className="profile-upload-success">
                <CheckCircle2 size={15} />
                Resume updated successfully
              </div>
            )}
          </div>
        </div>

        {/* Account */}
        <div className="profile-section">
          <div className="profile-section-header">
            <User size={18} style={{ color: "var(--accent)" }} />
            <h2>Account</h2>
          </div>

          <div className="profile-info-grid">
            <div className="profile-info-row">
              <span>Email</span>
              <span>{user?.email}</span>
            </div>
          </div>
        </div>

        {/* Links */}
        <div className="profile-quick-links">
          <Link to="/dashboard">View Applications</Link>
          <Link to="/jobs">Browse Jobs</Link>
        </div>

      </motion.div>
    </div>
  )
}