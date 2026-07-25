import { motion } from "framer-motion"
import { Link } from "react-router-dom"
import { ArrowRight, CheckCircle2 } from "lucide-react"

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-orb hero-orb-1" />
      <div className="hero-orb hero-orb-2" />

      <div className="hero-content">
        <motion.div
          className="hero-badge"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <CheckCircle2 size={13} />
          Verified jobs from top companies
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1 }}
        >
          Find Work That
          <br />
          <span>Matches Your Skills</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          Browse thousands of job listings from verified companies.
          Apply directly, hear back faster, and take the next step in your career.
        </motion.p>

        <motion.div
          className="hero-actions"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Link to="/jobs" className="hero-btn-primary">
            Browse Jobs
            <ArrowRight size={15} style={{ marginLeft: "0.4rem" }} />
          </Link>
          <Link to="/for-employers" className="hero-btn-secondary">
            For Employers
          </Link>
        </motion.div>

        <motion.div
          className="hero-features"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.45 }}
        >
          <span className="hero-feature">
            <CheckCircle2 size={13} />
            Free to apply
          </span>
          <span className="hero-feature">
            <CheckCircle2 size={13} />
            Remote and on-site
          </span>
          <span className="hero-feature">
            <CheckCircle2 size={13} />
            All experience levels
          </span>
        </motion.div>
      </div>
    </section>
  )
}