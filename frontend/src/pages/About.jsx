import { motion } from "framer-motion"
import { Mail, MapPin, Layers } from "lucide-react"

export default function About() {
  return (
    <div>
      <section className="about-hero">
        <motion.div
          className="about-hero-inner"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="about-badge">About Us</span>
          <h1>Built for Real Job Seekers</h1>
          <p>
            JobFinding is a modern career platform that connects talented professionals
            with great companies across India and beyond.
          </p>
        </motion.div>
      </section>

      <div className="about-content">
        <motion.div
          className="about-section"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
        >
          <h2>Our Mission</h2>
          <p>
            We built JobFinding because the job search process is broken.
            Too many platforms make it hard to apply, hard to hear back, and hard to know
            where you stand. We wanted to change that.
          </p>
          <p>
            On JobFinding, you apply directly to verified employers with your resume.
            You get real-time status updates in your dashboard. You receive email notifications
            when something changes. No ghosting. No mystery.
          </p>
        </motion.div>

        <motion.div
          className="about-section"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.05 }}
        >
          <h2>What We Offer</h2>
          <p>
            Browse hundreds of curated job listings across Engineering, Design, Data, DevOps,
            AI and more. Filter by job type — Full Time, Part Time, Remote, or Internship.
            Apply with your resume PDF and a personal cover letter, or use our AI assistant
            to generate one in seconds.
          </p>
          <div className="features">
            {[
              { title: "Real-time status", desc: "Know exactly where your application stands at all times." },
              { title: "PDF resume upload", desc: "Upload once, reuse across all your applications." },
              { title: "AI cover letters", desc: "Generate professional cover letters with Gemini AI." },
              { title: "Email notifications", desc: "Get notified by email when your status changes." },
              { title: "Admin reviewed", desc: "Every application is personally reviewed by the hiring team." },
              { title: "Free to use", desc: "No fees, no subscriptions. Completely free for job seekers." },
            ].map((f, i) => (
              <motion.div
                key={i}
                className="feature-item"
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
              >
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="about-section"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <h2>Get in Touch</h2>
          <p>
            Have questions or want to post jobs on JobFinding?
            Reach out to us directly.
          </p>
          <div className="contact-grid">
            <div className="contact-item">
              <Mail size={18} style={{ color: "var(--accent)", flexShrink: 0 }} />
              <div className="contact-details">
                <p className="contact-label">Email</p>
                <p className="contact-value">contact@jobfinding.com</p>
              </div>
            </div>
            <div className="contact-item">
              <MapPin size={18} style={{ color: "var(--accent)", flexShrink: 0 }} />
              <div className="contact-details">
                <p className="contact-label">Location</p>
                <p className="contact-value">India</p>
              </div>
            </div>
            <div className="contact-item">
              <Layers size={18} style={{ color: "var(--accent)", flexShrink: 0 }} />
              <div className="contact-details">
                <p className="contact-label">Built by</p>
                <p className="contact-value">Syed Junaid</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}