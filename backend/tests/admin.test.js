import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { signAdminToken } from "../lib/adminToken.js";
import { buildApp, adminHeaders, bearer, UID } from "./helpers.js";

test("correct secret + admin flag returns a session token", async () => {
  const { app } = buildApp();
  const res = await request(app).post("/api/admin/check").set(bearer("tok-admin")).send({ adminSecret: "s3cret" });
  assert.equal(res.body.isAdmin, true);
  assert.ok(res.body.token);
  assert.ok(res.body.expiresAt > Date.now());
});

test("wrong secret is not admin and gets no token", async () => {
  const { app } = buildApp();
  const res = await request(app).post("/api/admin/check").set(bearer("tok-admin")).send({ adminSecret: "nope" });
  assert.deepEqual(res.body, { isAdmin: false });
});

test("correct secret but not an admin in the database is not admin", async () => {
  const { app } = buildApp();
  const res = await request(app).post("/api/admin/check").set(bearer("tok-alice")).send({ adminSecret: "s3cret" });
  assert.deepEqual(res.body, { isAdmin: false });
});

test("with ADMIN_SECRET unset, nobody is admin (no undefined === undefined hole)", async () => {
  const { app } = buildApp({}, { ADMIN_SECRET: "" });
  const res = await request(app).post("/api/admin/check").set(bearer("tok-admin")).send({ adminSecret: "anything" });
  assert.equal(res.body.isAdmin, false);
  const fake = signAdminToken({ uid: UID.admin, secret: "", ttlMs: 1000 }).token;
  const list = await request(app).get("/api/admin/users").set({ ...bearer("tok-admin"), "x-admin-token": fake });
  assert.equal(list.status, 403);
});

test("the session survives a refresh: status accepts the saved token", async () => {
  const { app, config } = buildApp();
  const res = await request(app).get("/api/admin/status").set(adminHeaders(config));
  assert.equal(res.status, 200);
  assert.equal(res.body.isAdmin, true);
});

test("admin routes need the token, not just the login", async () => {
  const { app } = buildApp();
  assert.equal((await request(app).get("/api/admin/users").set(bearer("tok-admin"))).status, 403);
  assert.equal((await request(app).get("/api/admin/users")).status, 401);
});

test("one user's admin token does not work for another user", async () => {
  const { app, config } = buildApp();
  const stolen = adminHeaders(config)["x-admin-token"];
  const res = await request(app).get("/api/admin/users").set({ ...bearer("tok-alice"), "x-admin-token": stolen });
  assert.equal(res.status, 403);
});

test("revoking is_admin in the database kills an existing token immediately", async () => {
  const { app, config, supabase } = buildApp();
  const headers = adminHeaders(config);
  supabase.db.profiles.find((p) => p.id === UID.admin).is_admin = false;
  assert.equal((await request(app).get("/api/admin/status").set(headers)).status, 403);
});

test("admin attempts are limited per account, not shared between users", async () => {
  const { app } = buildApp();
  for (let i = 0; i < 10; i++) {
    const r = await request(app).post("/api/admin/check").set(bearer("tok-alice")).send({ adminSecret: "bad" });
    assert.equal(r.status, 200);
  }
  const blocked = await request(app).post("/api/admin/check").set(bearer("tok-alice")).send({ adminSecret: "bad" });
  assert.equal(blocked.status, 429);
  // a different account (the real admin) is NOT locked out by alice's attempts
  const admin = await request(app).post("/api/admin/check").set(bearer("tok-admin")).send({ adminSecret: "s3cret" });
  assert.equal(admin.body.isAdmin, true);
});

test("unauthenticated spam cannot burn the admin's attempts", async () => {
  const { app } = buildApp();
  for (let i = 0; i < 15; i++) await request(app).post("/api/admin/check").send({ adminSecret: "bad" });
  const admin = await request(app).post("/api/admin/check").set(bearer("tok-admin")).send({ adminSecret: "s3cret" });
  assert.equal(admin.body.isAdmin, true);
});

test("users list is paginated and reports the total", async () => {
  const { app, config } = buildApp();
  const res = await request(app).get("/api/admin/users?limit=1&page=0").set(adminHeaders(config));
  assert.equal(res.body.length, 1);
  assert.equal(res.headers["x-total-count"], "2");
  assert.equal((await request(app).get("/api/admin/users?limit=9999").set(adminHeaders(config))).status, 400);
});

test("analytics comes from one aggregate database call", async () => {
  const { app, config, supabase } = buildApp();
  const res = await request(app).get("/api/admin/analytics").set(adminHeaders(config));
  assert.equal(res.status, 200);
  assert.equal(supabase.calls.rpc.at(-1).name, "admin_analytics");
});
