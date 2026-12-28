export const notFound = (req, res) =>
  res.status(404).json({ error: "Route not found.", code: "not_found" });

export const errorHandler = (config) => (err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body.", code: "bad_json" });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large.", code: "too_large" });
  }
  if (err?.expose) {
    return res.status(err.status || 400).json({ error: err.message, code: err.code });
  }

  console.error(err);
  return res.status(500).json({
    error: config.isProd ? "Something went wrong. Please try again." : err?.message || "Server error",
    code: "server_error",
  });
};
