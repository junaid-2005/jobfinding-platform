import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../AuthContext";
import { supabase } from "../supabaseClient";
import JobCard from "../components/JobCard";
import SkeletonCard from "../components/SkeletonCard";
import SearchBar from "../components/SearchBar";
import { ChevronLeft, ChevronRight } from "lucide-react";

const LIMIT = 9;

export default function Jobs() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [filters, setFilters] = useState({
    title: "",
    location: "",
    type: "All",
  });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [bookmarks, setBookmarks] = useState({});

  // Load user bookmarks
  useEffect(() => {
    if (!user) return;
    supabase
      .from("bookmarks")
      .select("id, job_id")
      .eq("user_id", user.id)
      .then(({ data }) => {
        const map = {};
        data?.forEach((b) => {
          map[b.job_id] = b.id;
        });
        setBookmarks(map);
      });
  }, [user]);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(LIMIT),
      });
      if (filters.title.trim()) params.append("search", filters.title.trim());
      if (filters.location.trim())
        params.append("location", filters.location.trim());
      if (filters.type !== "All") params.append("type", filters.type);

      const res = await fetch(`/api/jobs?${params}`);
      const data = await res.json();

      if (data.jobs) {
        setJobs(data.jobs);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      } else if (Array.isArray(data)) {
        setJobs(data);
        setTotalPages(1);
        setTotal(data.length);
      }
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleSearch = (newFilters) => {
    setFilters(newFilters);
    setPage(0);
  };

  const toggleBookmark = async (job) => {
    if (!user) return;
    const existing = bookmarks[job.id];
    if (existing) {
      await supabase.from("bookmarks").delete().eq("id", existing);
      setBookmarks((prev) => {
        const next = { ...prev };
        delete next[job.id];
        return next;
      });
    } else {
      const { data } = await supabase
        .from("bookmarks")
        .insert([
          {
            user_id: user.id,
            job_id: job.id,
            job_title: job.title,
            company: job.company,
            location: job.location,
            type: job.type || "Full Time",
          },
        ])
        .select()
        .single();
      if (data) setBookmarks((prev) => ({ ...prev, [job.id]: data.id }));
    }
  };

  return (
    <div className="jobs-page">
      <section className="jobs-hero">
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.44 }}
        >
          Explore Opportunities
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          {total > 0
            ? `${total} position${total !== 1 ? "s" : ""} available right now`
            : "Browse verified job listings"}
        </motion.p>
      </section>

      <div className="jobs-container">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.14 }}
        >
          <SearchBar onSearch={handleSearch} initialValues={filters} />
        </motion.div>

        {loading ? (
          <div className="jobs-grid">
            {[...Array(LIMIT)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <motion.div
            className="no-jobs"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {filters.title || filters.location
              ? "No jobs match your search. Try different keywords."
              : "No jobs found. Try a different filter."}
          </motion.div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${page}-${filters.title}-${filters.location}-${filters.type}`}
              className="jobs-grid"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              {jobs.map((job, i) => (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: i * 0.04 }}
                >
                  <JobCard
                    job={job}
                    isBookmarked={!!bookmarks[job.id]}
                    onToggleBookmark={toggleBookmark}
                    showBookmark={!!user}
                  />
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        )}

        {!loading && totalPages > 1 && (
          <div className="pagination">
            <button
              className="pagination-btn"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <div className="pagination-pages">
              {[...Array(Math.min(totalPages, 7))].map((_, i) => (
                <button
                  key={i}
                  className={"pagination-num" + (i === page ? " active" : "")}
                  onClick={() => setPage(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <button
              className="pagination-btn"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page === totalPages - 1}
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
