import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { buildApp, adminHeaders, bearer, UID, JOB_OPEN, JOB_CLOSED } from "./helpers.js";

const aliceResume = `${UID.alice}/resume.pdf`;
const seed = (extra = {}) => ({ files: [aliceResume], ...extra });
const good = { job_id: JOB_OPEN, name: "Alice", resume_path: aliceResume, message: "Hi" };
const apply = (app, body = good, token = "tok-alice") => request(app).post("/api/apply").set(bearer(token)).send(body);

test("applying requires login", async () => {
  const { app } = buildApp(seed());
  assert.equal((await request(app).post("/api/apply").send(good)).status, 401);
});

test("a valid application is stored with data from the database and the token", async () => {
  const { app, supabase } = buildApp(seed());
  const res = await apply(app, { ...good, job_title: "Spoofed Title", email: "evil@x.com", status: "Accepted" });
  assert.equal(res.status, 200);
  const row = supabase.db.applications[0];
  assert.equal(row.job_title, "React Developer");
  assert.equal(row.email, "alice@example.com");
  assert.equal(row.user_id, UID.alice);
  assert.equal(row.status, "Pending");
});

test("fake or malformed job ids are rejected", async () => {
  const { app } = buildApp(seed());
  assert.equal((await apply(app, { ...good, job_id: "mock-1" })).status, 400);
  assert.equal((await apply(app, { ...good, job_id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd" })).status, 404);
});

test("closed jobs cannot be applied to", async () => {
  const { app } = buildApp(seed());
  const res = await apply(app, { ...good, job_id: JOB_CLOSED });
  assert.equal(res.status, 404);
  assert.equal(res.body.code, "job_closed");
});

test("resume path must be the caller's own file", async () => {
  const { app } = buildApp(seed({ files: [aliceResume, `${UID.bob}/resume.pdf`] }));
  assert.equal((await apply(app, { ...good, resume_path: `${UID.bob}/resume.pdf` })).status, 400);
  assert.equal((await apply(app, { ...good, resume_path: "https://evil.example/phish" })).status, 400);
  assert.equal((await apply(app, { ...good, resume_path: "../../etc/passwd" })).status, 400);
});

test("applying without an uploaded resume is refused", async () => {
  const { app } = buildApp({ files: [] });
  const res = await apply(app);
  assert.equal(res.status, 400);
  assert.equal(res.body.code, "no_resume");
});

test("name is required and inputs are length-limited", async () => {
  const { app } = buildApp(seed());
  assert.equal((await apply(app, { ...good, name: "  " })).status, 400);
  assert.equal((await apply(app, { ...good, message: "x".repeat(6000) })).status, 400);
});

test("applying twice returns 409", async () => {
  const { app, supabase } = buildApp(seed());
  assert.equal((await apply(app)).status, 200);
  const second = await apply(app);
  assert.equal(second.status, 409);
  assert.equal(supabase.db.applications.length, 1);
});

test("two simultaneous applications cannot both succeed", async () => {
  const { app, supabase } = buildApp(seed());
  const results = await Promise.all([apply(app), apply(app), apply(app)]);
  assert.equal(results.filter((r) => r.status === 200).length, 1);
  assert.equal(supabase.db.applications.length, 1);
});

test("users only see their own non-hidden applications", async () => {
  const { app } = buildApp(seed({ db: { applications: [
    { id: 1, user_id: UID.alice, job_id: JOB_OPEN, deleted_by_user: false, created_at: "2026-01-01" },
    { id: 2, user_id: UID.bob, job_id: JOB_OPEN, deleted_by_user: false, created_at: "2026-01-02" },
    { id: 3, user_id: UID.alice, job_id: JOB_OPEN, deleted_by_user: true, created_at: "2026-01-03" },
  ] } }));
  const res = await request(app).get("/api/applications/mine").set(bearer("tok-alice"));
  assert.deepEqual(res.body.map((a) => a.id), [1]);
});

test("a user cannot hide someone else's application", async () => {
  const { app, supabase } = buildApp({ db: { applications: [{ id: 5, user_id: UID.bob, deleted_by_user: false }] } });
  assert.equal((await request(app).put("/api/applications/5/hide").set(bearer("tok-alice"))).status, 403);
  assert.equal(supabase.db.applications[0].deleted_by_user, false);
  assert.equal((await request(app).put("/api/applications/999/hide").set(bearer("tok-alice"))).status, 404);
  assert.equal((await request(app).put("/api/applications/abc/hide").set(bearer("tok-alice"))).status, 400);
});

test("the full applications list is admin-only and paginated", async () => {
  const apps = Array.from({ length: 5 }, (_, i) => ({ id: i + 1, user_id: UID.bob, created_at: `2026-01-0${i + 1}` }));
  const { app, config } = buildApp({ db: { applications: apps } });
  assert.equal((await request(app).get("/api/applications").set(bearer("tok-alice"))).status, 403);
  const res = await request(app).get("/api/applications?limit=2").set(adminHeaders(config));
  assert.equal(res.body.length, 2);
  assert.equal(res.headers["x-total-count"], "5");
});

test("status updates accept only the four real statuses", async () => {
  const { app, config, supabase } = buildApp({ db: { applications: [{ id: 1, user_id: UID.bob, status: "Pending" }] } });
  const h = adminHeaders(config);
  assert.equal((await request(app).put("/api/applications/1/status").set(h).send({ status: "Hired!!" })).status, 400);
  assert.equal((await request(app).put("/api/applications/1/status").set(h).send({ status: "Accepted", admin_note: "Great" })).status, 200);
  assert.equal(supabase.db.applications[0].status, "Accepted");
  assert.equal((await request(app).put("/api/applications/404/status").set(h).send({ status: "Reviewed" })).status, 404);
  assert.equal((await request(app).put("/api/applications/1/status").set(bearer("tok-alice")).send({ status: "Accepted" })).status, 403);
});

test("admin gets a short-lived signed resume link; others cannot", async () => {
  const path = `${UID.bob}/resume.pdf`;
  const { app, config } = buildApp({ files: [path], db: { applications: [{ id: 1, user_id: UID.bob, resume_path: path }, { id: 2, user_id: UID.bob, resume_path: "https://evil.example/x" }, { id: 3, user_id: UID.bob, resume_path: "" }] } });
  const ok = await request(app).get("/api/applications/1/resume").set(adminHeaders(config));
  assert.equal(ok.status, 200);
  assert.match(ok.body.url, /ttl=60/);
  assert.equal((await request(app).get("/api/applications/2/resume").set(adminHeaders(config))).status, 404);
  assert.equal((await request(app).get("/api/applications/3/resume").set(adminHeaders(config))).status, 404);
  assert.equal((await request(app).get("/api/applications/1/resume").set(bearer("tok-alice"))).status, 403);
  assert.equal((await request(app).get("/api/applications/1/resume")).status, 401);
});

test("admin can delete an application", async () => {
  const { app, config, supabase } = buildApp({ db: { applications: [{ id: 1 }] } });
  assert.equal((await request(app).delete("/api/applications/1").set(adminHeaders(config))).status, 200);
  assert.equal(supabase.db.applications.length, 0);
});

test("an admin cannot review their own application", async () => {
  const { app, config, supabase } = buildApp({ db: { applications: [{ id: 1, user_id: UID.admin, status: "Pending" }] } });
  const res = await request(app).put("/api/applications/1/status").set(adminHeaders(config)).send({ status: "Accepted" });
  assert.equal(res.status, 403);
  assert.equal(res.body.code, "self_review");
  assert.equal(supabase.db.applications[0].status, "Pending");
});

test("an admin can still review other people's applications", async () => {
  const { app, config } = buildApp({ db: { applications: [{ id: 1, user_id: UID.bob, status: "Pending" }] } });
  const res = await request(app).put("/api/applications/1/status").set(adminHeaders(config)).send({ status: "Accepted" });
  assert.equal(res.status, 200);
});

test("Accepted and Rejected are final: they cannot be flipped", async () => {
  const { app, config, supabase } = buildApp({ db: { applications: [
    { id: 1, user_id: UID.bob, status: "Accepted" },
    { id: 2, user_id: UID.bob, status: "Rejected" },
  ] } });
  const h = adminHeaders(config);
  const a = await request(app).put("/api/applications/1/status").set(h).send({ status: "Rejected" });
  assert.equal(a.status, 409);
  assert.equal(a.body.code, "decision_final");
  assert.equal((await request(app).put("/api/applications/1/status").set(h).send({ status: "Reviewed" })).status, 409);
  assert.equal((await request(app).put("/api/applications/2/status").set(h).send({ status: "Accepted" })).status, 409);
  assert.equal(supabase.db.applications[0].status, "Accepted");
  assert.equal(supabase.db.applications[1].status, "Rejected");
});

test("a final decision can be re-sent to correct the message to the applicant", async () => {
  const { app, config, supabase } = buildApp({ db: { applications: [{ id: 1, user_id: UID.bob, status: "Accepted", admin_note: "typo" }] } });
  const res = await request(app).put("/api/applications/1/status").set(adminHeaders(config)).send({ status: "Accepted", admin_note: "Fixed message" });
  assert.equal(res.status, 200);
  assert.equal(supabase.db.applications[0].admin_note, "Fixed message");
});

test("Pending and Reviewed applications can move to any decision", async () => {
  const { app, config } = buildApp({ db: { applications: [
    { id: 1, user_id: UID.bob, status: "Pending" },
    { id: 2, user_id: UID.bob, status: "Reviewed" },
    { id: 3, user_id: UID.bob, status: null },
  ] } });
  const h = adminHeaders(config);
  assert.equal((await request(app).put("/api/applications/1/status").set(h).send({ status: "Reviewed" })).status, 200);
  assert.equal((await request(app).put("/api/applications/2/status").set(h).send({ status: "Rejected" })).status, 200);
  assert.equal((await request(app).put("/api/applications/3/status").set(h).send({ status: "Accepted" })).status, 200);
});
