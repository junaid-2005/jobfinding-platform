import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Mail,
  Briefcase,
  ClipboardList,
  CheckCircle,
  Users,
  ShieldCheck,
} from "lucide-react";

// Replace this with your real email address
const ADMIN_EMAIL = "syedjunaid2525@gmail.com";

const HOW_IT_WORKS = [
  {
    icon: Mail,
    title: "Contact the Admin",
    desc: "Send an email with your company name, role title, and job description. The admin reviews and posts it on your behalf.",
  },
  {
    icon: ClipboardList,
    title: "Applications Come In",
    desc: "Candidates apply directly through the platform. The admin manages all applications from a dedicated dashboard.",
  },
  {
    icon: CheckCircle,
    title: "Review and Decide",
    desc: "The admin accepts or rejects each application and the candidate receives an email notification instantly.",
  },
];

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Manually Reviewed",
    desc: "Every job posting is reviewed by the admin before going live. No automated or unmoderated listings.",
  },
  {
    icon: Users,
    title: "Real Applicants",
    desc: "Candidates submit a resume and cover letter for each role. No one-click spam applications.",
  },
  {
    icon: Briefcase,
    title: "All Employment Types",
    desc: "Full Time, Part Time, Remote, and Internship listings are all supported.",
  },
  {
    icon: Mail,
    title: "Email Notifications",
    desc: "Applicants receive professional email updates when their application status changes.",
  },
];

export default function ForEmployers() {
  const emailSubject = encodeURIComponent("Job Posting Request — JobFinding");
  const emailBody = encodeURIComponent(
    `Hi,\n\nI would like to post a job listing on JobFinding.\n\nCompany name:\nJob title:\nLocation:\nJob type (Full Time / Part Time / Remote / Internship):\nJob description:\n\nThank you.`,
  );

  return (
    <div className="employers-page">
      <section className="employers-hero">
        <motion.div
          className="employers-hero-inner"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48 }}
        >
          <span className="employers-hero-badge">For Employers</span>
          <h1>Hire through JobFinding</h1>
          <p>
            JobFinding is a focused, admin-managed job board. There is one
            person running this platform. If you want to post a role, contact
            the admin directly. Listings go live after a manual review, keeping
            quality high for candidates and employers alike.
          </p>
          <div className="employers-hero-actions">
            <a
              href={`mailto:${ADMIN_EMAIL}?subject=${emailSubject}&body=${emailBody}`}
              className="btn-contact-admin"
            >
              <Mail size={17} />
              Contact Admin to Post a Job
            </a>
            <Link to="/jobs" className="btn-browse-jobs">
              Browse Current Listings
            </Link>
          </div>
        </motion.div>
      </section>

      <section className="employers-how">
        <div className="employers-how-inner">
          <motion.div
            className="employers-section-header"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.42 }}
          >
            <h2>How it works</h2>
            <p>Simple, three-step process managed by a real person.</p>
          </motion.div>

          <div className="employers-steps">
            {HOW_IT_WORKS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={i}
                  className="employers-step"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.38, delay: i * 0.1 }}
                >
                  <div className="employers-step-num">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <div className="employers-step-icon">
                    <Icon size={20} />
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="employers-features">
        <div className="employers-features-inner">
          <motion.div
            className="employers-section-header"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.42 }}
          >
            <h2>What to expect</h2>
            <p>No self-serve portal, no automation. Just a real process.</p>
          </motion.div>

          <div className="employers-features-grid">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={i}
                  className="employers-feature-card"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.36, delay: i * 0.08 }}
                >
                  <div className="employers-feature-icon">
                    <Icon size={18} />
                  </div>
                  <h4>{f.title}</h4>
                  <p>{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="employers-cta">
        <motion.div
          className="employers-cta-inner"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.44 }}
        >
          <h2>Ready to post a role?</h2>
          <p>
            There is no self-service portal. The admin reviews every listing
            manually before it goes live. Send an email to get started.
            Responses typically come within 24 hours.
          </p>
          <a
            href={`mailto:${ADMIN_EMAIL}?subject=${emailSubject}&body=${emailBody}`}
            className="btn-contact-admin"
          >
            <Mail size={17} />
            Contact Admin
          </a>
          <p className="employers-cta-email-label">
            or email directly: <strong>{ADMIN_EMAIL}</strong>
          </p>
        </motion.div>
      </section>
    </div>
  );
}
