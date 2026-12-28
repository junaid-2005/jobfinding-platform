import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { buildApp, bearer } from "./helpers.js";
import { errorHandler } from "../middleware/errorHandler.js";

test("health check is public", async () => {
  const res = await request(buildApp().app).get("/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.status, "ok");
});

test("helmet security headers are present and the framework is not advertised", async () => {
  const res = await request(buildApp().app).get("/health");
  assert.ok(res.headers["x-content-type-options"]);
  assert.equal(res.headers["x-powered-by"], undefined);
});

test("unknown routes return JSON 404", async () => {
  const res = await request(buildApp().app).get("/api/nope");
  assert.equal(res.status, 404);
  assert.equal(res.body.code, "not_found");
});

for (const [method, path] of [
  ["post", "/api/apply"], ["get", "/api/applications"], ["get", "/api/applications/mine"],
  ["put", "/api/applications/1/status"], ["delete", "/api/applications/1"], ["put", "/api/applications/1/hide"],
  ["get", "/api/applications/1/resume"], ["post", "/api/ai/cover-letter"], ["post", "/api/admin/check"],
  ["get", "/api/admin/users"], ["get", "/api/admin/analytics"], ["get", "/api/admin/status"],
  ["post", "/api/jobs"], ["put", "/api/jobs/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"], ["delete", "/api/jobs/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"],
]) {
  test(`${method.toUpperCase()} ${path} requires login`, async () => {
    const res = await request(buildApp().app)[method](path);
    assert.equal(res.status, 401);
  });
}

test("an invalid login token is rejected", async () => {
  const res = await request(buildApp().app).get("/api/applications/mine").set(bearer("garbage"));
  assert.equal(res.status, 401);
});

test("malformed JSON is a 400, an oversized body is a 413", async () => {
  const { app } = buildApp();
  const bad = await request(app).post("/api/apply").set("Content-Type", "application/json").send("{oops");
  assert.equal(bad.status, 400);
  const big = await request(app).post("/api/apply").set(bearer("tok-alice")).send({ message: "x".repeat(200_000) });
  assert.equal(big.status, 413);
});

test("database errors never leak details in production", () => {
  const res = { status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  const log = console.error; console.error = () => {};
  errorHandler({ isProd: true })(new Error('relation "applications" does not exist'), {}, res, () => {});
  console.error = log;
  assert.equal(res.code, 500);
  assert.doesNotMatch(res.body.error, /applications/);
});

test("CORS: a listed origin is allowed, an unlisted one is not", async () => {
  const { app } = buildApp({}, { CLIENT_URL: "https://good.example" });
  const ok = await request(app).get("/health").set("Origin", "https://good.example");
  assert.equal(ok.headers["access-control-allow-origin"], "https://good.example");
  const bad = await request(app).get("/health").set("Origin", "https://evil.example");
  assert.equal(bad.headers["access-control-allow-origin"], undefined);
});
