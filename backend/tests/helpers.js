import { createApp } from "../app.js";
import { loadConfig } from "../config/env.js";
import { signAdminToken } from "../lib/adminToken.js";

const UID = {
  alice: "11111111-1111-4111-8111-111111111111",
  bob: "22222222-2222-4222-8222-222222222222",
  admin: "99999999-9999-4999-8999-999999999999",
};
export const JOB_OPEN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
export const JOB_CLOSED = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
export const users = {
  "tok-alice": { id: UID.alice, email: "alice@example.com" },
  "tok-bob": { id: UID.bob, email: "bob@example.com" },
  "tok-admin": { id: UID.admin, email: "admin@example.com" },
};
export { UID };

/** Minimal in-memory stand-in for the Supabase client calls the API uses. */
export const createFakeSupabase = (seed = {}) => {
  const db = {
    jobs: [
      { id: JOB_OPEN, title: "React Developer", company: "Acme", location: "Pune", description: "Build UIs", type: "Full Time", status: "active", created_at: "2026-01-02" },
      { id: JOB_CLOSED, title: "Old Role", company: "Gone Ltd", location: "Delhi", description: "Closed", type: "Contract", status: "closed", created_at: "2026-01-01" },
    ],
    applications: [],
    profiles: [
      { id: UID.admin, email: "admin@example.com", is_admin: true, created_at: "2026-01-01" },
      { id: UID.alice, email: "alice@example.com", is_admin: false, created_at: "2026-01-02" },
    ],
    ...seed.db,
  };
  const files = new Set(seed.files || []);
  const ai = new Map();
  const calls = { rpc: [] };
  const fail = seed.fail || {};
  let nextAppId = 1;
  let nextJobN = 1;

  class Query {
    constructor(table) { Object.assign(this, { table, op: "select", filters: [], payload: null, order_: null, range_: null, one: null, wantCount: false, returning: false }); }
    select(_cols, opts = {}) { if (this.op !== "select") this.returning = true; this.wantCount = !!opts.count; return this; }
    insert(rows) { this.op = "insert"; this.payload = rows; return this; }
    update(p) { this.op = "update"; this.payload = p; return this; }
    delete() { this.op = "delete"; return this; }
    eq(c, v) { this.filters.push((r) => r[c] === v); return this; }
    ilike(c, pattern) {
      const needle = pattern.replace(/^%|%$/g, "").replace(/\\(.)/g, "$1").toLowerCase();
      this.filters.push((r) => String(r[c] || "").toLowerCase().includes(needle));
      return this;
    }
    textSearch(_c, q) {
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      this.filters.push((r) => words.every((w) => `${r.title} ${r.company} ${r.description}`.toLowerCase().includes(w)));
      return this;
    }
    order(c, { ascending = true } = {}) { this.order_ = [c, ascending]; return this; }
    range(a, b) { this.range_ = [a, b]; return this; }
    single() { this.one = "one"; return this; }
    maybeSingle() { this.one = "maybe"; return this; }
    then(resolve, reject) { return Promise.resolve(this.run()).then(resolve, reject); }

    run() {
      if (fail[this.table]) return { data: null, error: { message: `${this.table} is down` }, count: null };
      const rows = db[this.table];
      const match = (r) => this.filters.every((f) => f(r));
      const pick = (list) => {
        if (this.one === "one") return list.length === 1 ? { data: list[0], error: null } : { data: null, error: { code: "PGRST116", message: "not one row" } };
        if (this.one === "maybe") return { data: list[0] ?? null, error: null };
        return { data: list, error: null };
      };

      if (this.op === "insert") {
        const out = [];
        for (const row of this.payload) {
          if (this.table === "applications" && rows.some((r) => r.job_id === row.job_id && r.user_id === row.user_id)) {
            return { data: null, error: { code: "23505", message: "duplicate key" } };
          }
          const rec = { ...row, id: this.table === "applications" ? nextAppId++ : `cccccccc-cccc-4ccc-8ccc-${String(nextJobN++).padStart(12, "0")}`, created_at: new Date().toISOString() };
          rows.push(rec);
          out.push(rec);
        }
        return this.returning ? pick(out) : { data: null, error: null };
      }
      if (this.op === "update") {
        const hit = rows.filter(match);
        hit.forEach((r) => Object.assign(r, this.payload));
        return this.returning ? pick(hit) : { data: null, error: null };
      }
      if (this.op === "delete") {
        db[this.table] = rows.filter((r) => !match(r));
        return { data: null, error: null };
      }

      let list = rows.filter(match);
      const total = list.length;
      if (this.order_) { const [c, asc] = this.order_; list = [...list].sort((a, b) => (a[c] > b[c] ? 1 : -1) * (asc ? 1 : -1)); }
      if (this.range_) list = list.slice(this.range_[0], this.range_[1] + 1);
      const result = pick(list);
      return this.wantCount ? { ...result, count: total } : result;
    }
  }

  const rpcDefaults = {
    job_applicant_counts: ({ p_job_ids }) => {
      const m = {};
      db.applications.forEach((a) => { if (p_job_ids.includes(a.job_id)) m[a.job_id] = (m[a.job_id] || 0) + 1; });
      return { data: Object.entries(m).map(([job_id, applicants]) => ({ job_id, applicants })), error: null };
    },
    consume_ai_usage: ({ p_user, p_feature, p_limit }) => {
      const k = `${p_user}:${p_feature}`; const n = ai.get(k) || 0;
      if (n >= p_limit) return { data: null, error: null };
      ai.set(k, n + 1); return { data: n + 1, error: null };
    },
    refund_ai_usage: ({ p_user, p_feature }) => { const k = `${p_user}:${p_feature}`; ai.set(k, Math.max((ai.get(k) || 0) - 1, 0)); return { data: null, error: null }; },
    admin_analytics: () => ({ data: { totalApplications: db.applications.length, statusData: [], topJobs: [] }, error: null }),
  };

  return {
    db, calls, ai,
    from: (t) => new Query(t),
    rpc: async (name, args) => {
      calls.rpc.push({ name, args });
      const handler = seed.rpc?.[name] || rpcDefaults[name];
      return handler ? handler(args) : { data: null, error: { message: `no rpc ${name}` } };
    },
    auth: {
      getUser: async (token) => users[token] ? { data: { user: users[token] }, error: null } : { data: { user: null }, error: { message: "bad token" } },
    },
    storage: {
      from: () => ({
        list: async (prefix, opts = {}) => {
          if (fail.storage) return { data: null, error: { message: "storage down" } };
          const names = [...files].filter((f) => f.startsWith(`${prefix}/`)).map((f) => ({ name: f.slice(prefix.length + 1) }));
          return { data: opts.search ? names.filter((n) => n.name.includes(opts.search)) : names, error: null };
        },
        createSignedUrl: async (path, ttl) => files.has(path) ? { data: { signedUrl: `https://signed.example/${path}?ttl=${ttl}` }, error: null } : { data: null, error: { message: "not found" } },
      }),
    },
  };
};

export const buildApp = (seed = {}, env = {}, fetchImpl) => {
  const config = loadConfig({ ADMIN_SECRET: "s3cret", GEMINI_API_KEY: "gem-key", TRUST_PROXY: "1", ...env });
  const supabase = createFakeSupabase(seed);
  const fetchCalls = [];
  const defaultFetch = async (url, init) => {
    fetchCalls.push({ url, init });
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: "Dear Hiring Manager, hello. Sincerely, Test" }] } }] }) };
  };
  const wrapped = fetchImpl ? async (url, init) => { fetchCalls.push({ url, init }); return fetchImpl(url, init); } : defaultFetch;
  const app = createApp({ supabase, config, fetchImpl: wrapped });
  return { app, supabase, config, fetchCalls };
};

export const adminHeaders = (config, token = "tok-admin", uid = UID.admin) => ({
  Authorization: `Bearer ${token}`,
  "x-admin-token": signAdminToken({ uid, secret: config.adminSecret, ttlMs: 60_000 }).token,
});
export const bearer = (token) => ({ Authorization: `Bearer ${token}` });
