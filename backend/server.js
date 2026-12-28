import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { createApp } from "./app.js";
import { loadConfig } from "./config/env.js";

dotenv.config({ quiet: true });
const config = loadConfig();

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE) {
  console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE are required.");
  process.exit(1);
}
if (!config.adminSecret) console.warn("ADMIN_SECRET is not set: admin access is disabled.");
if (!config.geminiKey) console.warn("GEMINI_API_KEY is not set: AI cover letters are disabled.");

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
const app = createApp({ supabase, config });

const server = app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}${config.isProd ? " (production)" : ""}`);
});

const shutdown = (signal) => {
  console.log(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
