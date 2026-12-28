import express from "express";
import cors from "cors";
import helmet from "helmet";

import { generalLimiter } from "./middleware/rateLimit.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { jobsRouter } from "./routes/jobs.js";
import { adminRouter } from "./routes/admin.js";
import { applicationsRouter } from "./routes/applications.js";
import { aiRouter } from "./routes/ai.js";

/** Builds the Express app. Dependencies are injected so tests can fake them. */
export const createApp = ({ supabase, config, fetchImpl = globalThis.fetch }) => {
  const app = express();
  const deps = { supabase, config, fetchImpl };

  if (config.trustProxy > 0) app.set("trust proxy", config.trustProxy);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => callback(null, !origin || config.clientUrls.includes(origin)),
    }),
  );
  app.use(express.json({ limit: "50kb" }));
  app.use(generalLimiter());

  app.get("/health", (req, res) => res.json({ status: "ok", uptime: Math.round(process.uptime()) }));

  app.use("/api/jobs", jobsRouter(deps));
  app.use("/api/admin", adminRouter(deps));
  app.use("/api/ai", aiRouter(deps));
  app.use("/api", applicationsRouter(deps));

  app.use(notFound);
  app.use(errorHandler(config));
  return app;
};
