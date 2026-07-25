import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  ArrowRight,
  MapPin,
  Briefcase,
  Users,
  CheckCircle,
  TrendingUp,
  Globe,
  Clock,
} from "lucide-react";
import CountUp from "react-countup";
import JobCard from "../components/JobCard";
import SkeletonCard from "../components/SkeletonCard";

import heroImg from "../assets/hero-bg.jpg";
import remoteImg from "../assets/remote-work.jpg";
import growthImg from "../assets/career-growth.jpg";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1] },
  },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

function Section({ children, className = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      variants={stagger}
      initial="hidden"
      animate={inView ? "show" : "hidden"}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function StatItem({ value, suffix = "", label }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  return (
    <div className="stat-item" ref={ref}>
      <span className="stat-num">
        {inView ? (
          <CountUp end={value} duration={2} suffix={suffix} />
        ) : (
          `0${suffix}`
        )}
      </span>
      <span className="stat-text">{label}</span>
    </div>
  );
}

export default function Home() {
  const [jobs, setJobs] = useState([]);
  const [jobCount, setJobCount] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/jobs?limit=6&page=0")
      .then((r) => r.json())
      .then((data) => {
        const list = data.jobs ?? (Array.isArray(data) ? data : []);
        setJobs(list);
        setJobCount(data.total ?? list.length);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="home">
      {/* ── HERO ─────────────────────────────────────── */}
      <section className="home-hero">
        <div
          className="home-hero__bg"
          style={{ backgroundImage: `url(${heroImg})` }}
          aria-hidden="true"
        />
        <div className="home-hero__overlay" aria-hidden="true" />

        <div className="home-hero__content">
          <motion.span
            className="home-hero__badge"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.1 }}
          >
            <Briefcase size={13} />
            Career Platform
          </motion.span>

          <motion.h1
            className="home-hero__title"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.52,
              delay: 0.18,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            Find the role that
            <br />
            <span>actually fits you</span>
          </motion.h1>

          <motion.p
            className="home-hero__desc"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.46, delay: 0.28 }}
          >
            {jobCount !== null
              ? `${jobCount} curated openings from verified companies.`
              : "Curated openings from verified companies."}{" "}
            No recruiter spam, no inflated numbers. Just real jobs and a
            straightforward application process.
          </motion.p>

          <motion.div
            className="home-hero__actions"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.36 }}
          >
            <Link to="/jobs" className="home-hero__btn-primary">
              Browse Jobs <ArrowRight size={16} />
            </Link>
            <Link to="/register" className="home-hero__btn-secondary">
              Create Free Account
            </Link>
          </motion.div>

          <motion.div
            className="home-hero__trust"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.5 }}
          >
            {[
              "Free to apply",
              "PDF resume upload",
              "AI cover letters",
              "Email notifications",
            ].map((t) => (
              <span key={t} className="home-hero__trust-item">
                <CheckCircle size={13} /> {t}
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── STATS ────────────────────────────────────── */}
      <div className="home-stats">
        <div className="home-stats__inner">
          <StatItem value={jobCount ?? 45} suffix="+" label="Live Positions" />
          <div className="home-stats__divider" />
          <StatItem value={4} suffix="+" label="Job Types" />
          <div className="home-stats__divider" />
          <StatItem value={100} suffix="%" label="Free to Apply" />
          <div className="home-stats__divider" />
          <StatItem value={24} suffix="h" label="Avg. Response" />
        </div>
      </div>

      {/* ── FEATURED JOBS ────────────────────────────── */}
      <section className="home-jobs">
        <div className="home-jobs__inner">
          <Section>
            <motion.div className="home-jobs__header" variants={fadeUp}>
              <div>
                <h2>Featured Opportunities</h2>
                <p>Current openings from verified companies</p>
              </div>
              <Link to="/jobs" className="home-jobs__view-all">
                View all jobs <ArrowRight size={14} />
              </Link>
            </motion.div>
          </Section>

          {loading ? (
            <div className="jobs-grid">
              {[...Array(6)].map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <div className="no-jobs">
              No jobs available right now. Check back soon.
            </div>
          ) : (
            <motion.div
              className="jobs-grid"
              variants={stagger}
              initial="hidden"
              animate="show"
            >
              {jobs.slice(0, 6).map((job) => (
                <motion.div key={job.id} variants={fadeUp}>
                  <JobCard job={job} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* ── REMOTE WORK SECTION (uses remote-work.jpg) ─ */}
      <section className="home-split home-split--dark">
        <div className="home-split__inner">
          <div className="home-split__image">
            <img
              src={remoteImg}
              alt="Remote work opportunities"
              loading="lazy"
            />
            <div className="home-split__image-tag">
              <Globe size={14} />
              Remote-first roles available
            </div>
          </div>
          <Section className="home-split__content">
            <motion.span className="home-split__label" variants={fadeUp}>
              Remote Opportunities
            </motion.span>
            <motion.h2 variants={fadeUp}>
              Work from anywhere.
              <br />
              Hire from everywhere.
            </motion.h2>
            <motion.p variants={fadeUp}>
              Our job board features a dedicated selection of remote and hybrid
              roles across engineering, design, marketing, and operations.
              Whether you're looking for full remote or a flexible hybrid
              arrangement, we have positions that match your lifestyle.
            </motion.p>
            <motion.ul className="home-split__list" variants={fadeUp}>
              {[
                "Full-time remote positions across all departments",
                "Hybrid roles with flexible in-office schedules",
                "Internships available for students and fresh graduates",
                "Positions across India and globally distributed teams",
              ].map((item) => (
                <li key={item}>
                  <CheckCircle size={15} />
                  {item}
                </li>
              ))}
            </motion.ul>
            <motion.div variants={fadeUp}>
              <Link to="/jobs" className="home-split__btn">
                Browse Remote Jobs <ArrowRight size={15} />
              </Link>
            </motion.div>
          </Section>
        </div>
      </section>

      {/* ── CAREER GROWTH SECTION (uses career-growth.jpg) */}
      <section className="home-split">
        <div className="home-split__inner home-split__inner--reverse">
          <Section className="home-split__content">
            <motion.span className="home-split__label" variants={fadeUp}>
              Career Development
            </motion.span>
            <motion.h2 variants={fadeUp}>
              Grow your career
              <br />
              with the right move.
            </motion.h2>
            <motion.p variants={fadeUp}>
              Every application you submit through JobFinding connects you
              directly to a real hiring decision-maker — no black-box
              algorithms, no ATS filters silently rejecting you. Your resume and
              cover letter reach the person who actually makes the call.
            </motion.p>
            <motion.div className="home-split__feature-grid" variants={fadeUp}>
              {[
                {
                  icon: TrendingUp,
                  title: "AI Cover Letters",
                  desc: "Generate professional cover letters with Gemini AI in seconds.",
                },
                {
                  icon: Clock,
                  title: "Status Updates",
                  desc: "Real-time email notifications when your application status changes.",
                },
                {
                  icon: Users,
                  title: "Direct Applications",
                  desc: "Your application goes straight to the employer — no middlemen.",
                },
                {
                  icon: Briefcase,
                  title: "All Levels Welcome",
                  desc: "Internships to senior roles. Find what matches your experience.",
                },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.title} className="home-split__feature">
                    <div className="home-split__feature-icon">
                      <Icon size={16} />
                    </div>
                    <div>
                      <h4>{f.title}</h4>
                      <p>{f.desc}</p>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </Section>
          <div className="home-split__image">
            <img src={growthImg} alt="Career growth" loading="lazy" />
            <div className="home-split__image-tag home-split__image-tag--right">
              <TrendingUp size={14} />
              Career growth starts here
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────── */}
      <section className="home-how">
        <div className="home-how__inner">
          <Section>
            <motion.div className="home-how__header" variants={fadeUp}>
              <h2>How it works</h2>
              <p>
                Get hired in three simple steps — no confusion, no gatekeeping.
              </p>
            </motion.div>

            <motion.div className="home-how__steps" variants={stagger}>
              {[
                {
                  num: "01",
                  icon: Briefcase,
                  title: "Browse Curated Listings",
                  desc: "Filter by job type, location, or keyword. Every listing is reviewed before going live — no spam, no ghost jobs.",
                },
                {
                  num: "02",
                  icon: Users,
                  title: "Apply in Minutes",
                  desc: "Upload your resume once. Use our AI tool to generate a cover letter, or write your own. One click to submit.",
                },
                {
                  num: "03",
                  icon: TrendingUp,
                  title: "Track Every Application",
                  desc: "Your dashboard shows the live status of every application. You get an email the moment a recruiter responds.",
                },
              ].map((step, i) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={i}
                    className="home-how__step"
                    variants={fadeUp}
                  >
                    <div className="home-how__step-num">{step.num}</div>
                    <div className="home-how__step-icon">
                      <Icon size={20} />
                    </div>
                    <h3>{step.title}</h3>
                    <p>{step.desc}</p>
                  </motion.div>
                );
              })}
            </motion.div>
          </Section>
        </div>
      </section>

      {/* ── FOR EMPLOYERS ────────────────────────────── */}
      <section className="home-employers">
        <div className="home-employers__inner">
          <Section className="home-employers__content">
            <motion.span
              className="home-split__label home-split__label--light"
              variants={fadeUp}
            >
              For Employers
            </motion.span>
            <motion.h2 variants={fadeUp}>
              Hire through a platform
              <br />
              that respects your time.
            </motion.h2>
            <motion.p variants={fadeUp}>
              JobFinding is admin-managed — every listing is reviewed before
              going live. Candidates apply with a real resume and cover letter.
              You receive structured applications you can actually evaluate, not
              a wall of one-click submissions.
            </motion.p>
            <motion.ul
              className="home-split__list home-split__list--light"
              variants={fadeUp}
            >
              {[
                "Post a role by emailing the admin — live within 24 hours",
                "All applications in one place with resume PDF access",
                "Accept or reject with one click — applicant gets notified",
                "No cost during early access",
              ].map((item) => (
                <li key={item}>
                  <CheckCircle size={15} /> {item}
                </li>
              ))}
            </motion.ul>
            <motion.div variants={fadeUp}>
              <Link
                to="/for-employers"
                className="home-split__btn home-split__btn--light"
              >
                Learn More <ArrowRight size={15} />
              </Link>
            </motion.div>
          </Section>

          <Section>
            <motion.div className="home-employers__card" variants={fadeUp}>
              <div className="home-employers__card-header">
                <div
                  className="home-employers__card-dot"
                  style={{ background: "#ef4444" }}
                />
                <div
                  className="home-employers__card-dot"
                  style={{ background: "#f59e0b" }}
                />
                <div
                  className="home-employers__card-dot"
                  style={{ background: "#10b981" }}
                />
                <span
                  style={{
                    marginLeft: "auto",
                    fontSize: "0.72rem",
                    color: "rgba(255,255,255,0.4)",
                  }}
                >
                  Admin Dashboard
                </span>
              </div>
              <div className="home-employers__card-body">
                {[
                  { label: "Total Applications", value: "—", highlight: false },
                  { label: "Pending Review", value: "—", highlight: false },
                  { label: "Accepted", value: "—", highlight: true },
                  { label: "Active Jobs", value: "—", highlight: false },
                ].map((row) => (
                  <div key={row.label} className="home-employers__card-row">
                    <span>{row.label}</span>
                    <span
                      style={{
                        color: row.highlight
                          ? "#10b981"
                          : "rgba(255,255,255,0.5)",
                      }}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
                <div className="home-employers__card-divider" />
                <div
                  style={{
                    fontSize: "0.78rem",
                    color: "rgba(255,255,255,0.38)",
                    textAlign: "center",
                  }}
                >
                  Real-time application management
                </div>
              </div>
            </motion.div>
          </Section>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────── */}
      <section className="home-cta">
        <Section>
          <motion.div className="home-cta__inner" variants={fadeUp}>
            <h2>Ready to find your next role?</h2>
            <p>
              Browse current openings and apply in minutes. No account required
              to browse — create one when you're ready to apply.
            </p>
            <div className="home-cta__actions">
              <Link to="/jobs" className="home-hero__btn-primary">
                Browse All Jobs <ArrowRight size={16} />
              </Link>
              <Link to="/register" className="home-hero__btn-secondary">
                Create Free Account
              </Link>
            </div>
          </motion.div>
        </Section>
      </section>
    </div>
  );
}
