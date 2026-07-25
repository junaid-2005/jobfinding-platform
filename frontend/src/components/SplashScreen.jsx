import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layers } from "lucide-react";

export default function SplashScreen({ onComplete }) {
  const [phase, setPhase] = useState("center"); // 'center' | 'exit'

  useEffect(() => {
    // Hold centered logo for 1.1s, then start exit
    const t1 = setTimeout(() => setPhase("exit"), 1100);
    // Tell parent splash is done after exit animation (0.7s)
    const t2 = setTimeout(() => onComplete(), 1100 + 700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <AnimatePresence>
      {phase === "center" && (
        <motion.div
          className="splash-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.32, 0, 0.67, 0] }}
        >
          {/* Background fades away */}
          <motion.div
            className="splash-bg"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          />

          {/* Logo mark — this is the element that "flies" using layoutId.
              The Navbar renders the same layoutId="logo-mark" element,
              so Framer Motion automatically animates between the two
              positions when the splash exits and the navbar appears. */}
          <motion.div
            className="splash-logo-wrap"
            initial={{ opacity: 0, scale: 0.82 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              layoutId="logo-mark"
              className="splash-logo-icon"
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
              <Layers size={22} strokeWidth={2} />
            </motion.div>

            <motion.div
              className="splash-logo-text"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.45, delay: 0.18, ease: "easeOut" }}
            >
              <span className="splash-logo-name">
                Job<span>Finding</span>
              </span>
              <span className="splash-logo-tagline">Career Platform</span>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
