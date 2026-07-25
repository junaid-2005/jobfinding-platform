import { Link } from "react-router-dom";

// IMPORTANT: replace this with your real email address
const ADMIN_EMAIL = "syedjunaid2525@gmail.com";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__col footer__col--brand">
          <Link to="/" className="footer__brand">
            <span className="footer__brand-mark">JF</span>
            <span>JobFinding</span>
          </Link>
          <p className="footer__tagline">
            A focused job board connecting people to roles that match their
            skills.
          </p>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Product</h4>
          <Link to="/jobs" className="footer__link">
            Browse jobs
          </Link>
          <Link to="/for-employers" className="footer__link">
            For employers
          </Link>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Company</h4>
          <Link to="/about" className="footer__link">
            About
          </Link>
          <a href={`mailto:${ADMIN_EMAIL}`} className="footer__link">
            Contact
          </a>
        </div>
      </div>

      <div className="footer__bottom">
        <p>&copy; {new Date().getFullYear()} JobFinding. All rights reserved.</p>
      </div>
    </footer>
  );
}