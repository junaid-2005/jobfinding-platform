import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { buildApp, adminHeaders, bearer, JOB_OPEN, JOB_CLOSED } from "./helpers.js";

const manyJobs = (n) =>
  Array.from({ length: n }, (_, i) => ({
    id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
    title: `Job ${i}`, company: "Co", location: "Pune", description: "d", type: i % 2 ? "Internship" : "Full Time",
    status: "active", created_at: `2026-02-${String(i + 1).padStart(2, "0")}`,
  }));

test("lists only active jobs with pagination metadata", async () => {
  const { app } = buildApp();
  const res = await request(app).get("/api/jobs");
  assert.equal(res.status, 200);
  assert.equal(res.body.total, 1);
  assert.equal(res.body.jobs[0].id, JOB_OPEN);
  assert.equal(res.body.totalPages, 1);
});

test("paginates: page and limit slice the list", async () => {
  const { app } = buildApp({ db: { jobs: manyJobs(25) } });
  const res = await request(app).get("/api/jobs?page=1&limit=10");
  assert.equal(res.body.jobs.length, 10);
  assert.equal(res.body.total, 25);
  assert.equal(res.body.totalPages, 3);
  const last = await request(app).get("/api/jobs?page=2&limit=10");
  assert.equal(last.body.jobs.length, 5);
});

test("limit is capped: absurd values are rejected, not honoured", async () => {
  const { app } = buildApp();
  assert.equal((await request(app).get("/api/jobs?limit=1000000")).status, 400);
  assert.equal((await request(app).get("/api/jobs?limit=0")).status, 400);
  assert.equal((await request(app).get("/api/jobs?page=-1")).status, 400);
  assert.equal((await request(app).get("/api/jobs?page=abc")).status, 400);
  assert.equal((await request(app).get("/api/jobs?limit=100")).status, 200);
});

test("filters by type, location and search text", async () => {
  const { app } = buildApp({ db: { jobs: manyJobs(10) } });
  assert.equal((await request(app).get("/api/jobs?type=Internship")).body.total, 5);
  assert.equal((await request(app).get("/api/jobs?type=All")).body.total, 10);
  assert.equal((await request(app).get("/api/jobs?location=pun")).body.total, 10);
  assert.equal((await request(app).get("/api/jobs?search=Job 3")).body.total, 1);
});

test("an empty database returns an empty list, never fake jobs", async () => {
  const { app } = buildApp({ db: { jobs: [] } });
  const res = await request(app).get("/api/jobs");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.jobs, []);
  assert.equal(res.body.total, 0);
});

test("a database outage is a 503 error, never fake jobs with a 200", async () => {
  const { app } = buildApp({ fail: { jobs: true } });
  const res = await request(app).get("/api/jobs");
  assert.equal(res.status, 503);
  assert.equal(res.body.jobs, undefined);
});

test("attaches applicant counts using one aggregate call", async () => {
  const { app, supabase } = buildApp({ db: { applications: [{ job_id: JOB_OPEN, user_id: "x" }, { job_id: JOB_OPEN, user_id: "y" }] } });
  const res = await request(app).get("/api/jobs");
  assert.equal(res.body.jobs[0].applicant_count, 2);
  assert.equal(supabase.calls.rpc.filter((c) => c.name === "job_applicant_counts").length, 1);
});

test("single job: invalid id 400, unknown 404, closed job 404, open job 200", async () => {
  const { app } = buildApp();
  assert.equal((await request(app).get("/api/jobs/mock-1")).status, 400);
  assert.equal((await request(app).get("/api/jobs/dddddddd-dddd-4ddd-8ddd-dddddddddddd")).status, 404);
  assert.equal((await request(app).get(`/api/jobs/${JOB_CLOSED}`)).status, 404);
  assert.equal((await request(app).get(`/api/jobs/${JOB_OPEN}`)).status, 200);
});

test("creating, editing and deleting jobs needs a real admin session", async () => {
  const { app, config } = buildApp();
  const body = { title: "New", company: "Co" };
  assert.equal((await request(app).post("/api/jobs").send(body)).status, 401);
  assert.equal((await request(app).post("/api/jobs").set(bearer("tok-alice")).send(body)).status, 403);
  assert.equal((await request(app).post("/api/jobs").set(bearer("tok-admin")).send(body)).status, 403);
  const ok = await request(app).post("/api/jobs").set(adminHeaders(config)).send(body);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.status, "active");
  const upd = await request(app).put(`/api/jobs/${JOB_OPEN}`).set(adminHeaders(config)).send({ title: "Edited", company: "Acme" });
  assert.equal(upd.body.title, "Edited");
  assert.equal((await request(app).delete(`/api/jobs/${JOB_OPEN}`).set(adminHeaders(config))).status, 200);
});

test("job input is validated", async () => {
  const { app, config } = buildApp();
  const h = adminHeaders(config);
  assert.equal((await request(app).post("/api/jobs").set(h).send({ company: "Co" })).status, 400);
  assert.equal((await request(app).post("/api/jobs").set(h).send({ title: "x".repeat(500), company: "Co" })).status, 400);
});
