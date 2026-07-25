import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import { CheckCircle2 } from "lucide-react"

export default function Success() {
  return (
    <div className="success-page">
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
          Your application has been received successfully.
          You will be notified when there is an update on your application status.
        </p>
        <div className="success-actions">
          <Link to="/dashboard" className="success-btn-primary">View Dashboard</Link>
          <Link to="/jobs"      className="success-btn-secondary">Browse More Jobs</Link>
        </div>
      </motion.div>
    </div>
  )
}