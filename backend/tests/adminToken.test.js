import test from "node:test";
import assert from "node:assert/strict";
import { safeEqual, signAdminToken, verifyAdminToken } from "../lib/adminToken.js";

const secret = "top-secret";

test("a freshly signed token verifies for the same user", () => {
  const { token } = signAdminToken({ uid: "u1", secret, ttlMs: 1000 });
  assert.equal(verifyAdminToken(token, { uid: "u1", secret }), true);
});

test("a token is useless for a different user", () => {
  const { token } = signAdminToken({ uid: "u1", secret, ttlMs: 1000 });
  assert.equal(verifyAdminToken(token, { uid: "u2", secret }), false);
});

test("a tampered payload or signature is rejected", () => {
  const { token } = signAdminToken({ uid: "u1", secret, ttlMs: 1000 });
  const [payload, sig] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ uid: "u1", exp: Date.now() + 9e9 })).toString("base64url");
  assert.equal(verifyAdminToken(`${forged}.${sig}`, { uid: "u1", secret }), false);
  assert.equal(verifyAdminToken(`${payload}.AAAA`, { uid: "u1", secret }), false);
});

test("expired tokens are rejected", () => {
  const { token } = signAdminToken({ uid: "u1", secret, ttlMs: 1000, now: 1_000_000 });
  assert.equal(verifyAdminToken(token, { uid: "u1", secret, now: 1_000_000 + 1001 }), false);
  assert.equal(verifyAdminToken(token, { uid: "u1", secret, now: 1_000_000 + 999 }), true);
});

test("a token signed with another secret is rejected", () => {
  const { token } = signAdminToken({ uid: "u1", secret: "other", ttlMs: 1000 });
  assert.equal(verifyAdminToken(token, { uid: "u1", secret }), false);
});

test("with no secret configured nothing verifies (fails closed)", () => {
  const { token } = signAdminToken({ uid: "u1", secret, ttlMs: 1000 });
  assert.equal(verifyAdminToken(token, { uid: "u1", secret: "" }), false);
  assert.equal(verifyAdminToken(undefined, { uid: "u1", secret }), false);
  assert.equal(verifyAdminToken("a.b.c", { uid: "u1", secret }), false);
});

test("safeEqual compares correctly regardless of length", () => {
  assert.equal(safeEqual("abc", "abc"), true);
  assert.equal(safeEqual("abc", "abd"), false);
  assert.equal(safeEqual("abc", "abcd"), false);
});
