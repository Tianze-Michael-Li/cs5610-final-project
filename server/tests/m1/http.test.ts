import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { setupTestApp, clientUrl } from "../helpers/setup";

const testApp = setupTestApp();

test("health and CORS allow the client's authorization header", async () => {
  const response = await request(testApp.app).get("/api/health").set("Origin", clientUrl).expect(200);
  assert.deepEqual(response.body, { status: "ok" });
  assert.equal(response.headers["access-control-allow-origin"], clientUrl);
  assert.equal(response.headers["access-control-allow-credentials"], undefined);
  const preflight = await request(testApp.app).options("/api/users/current/courses").set("Origin", clientUrl)
    .set("Access-Control-Request-Method", "POST").set("Access-Control-Request-Headers", "authorization,content-type").expect(204);
  assert.equal(preflight.headers["access-control-allow-headers"], "authorization,content-type");
  const other = await request(testApp.app).get("/api/health").set("Origin", "https://other.example");
  assert.notEqual(other.headers["access-control-allow-origin"], "https://other.example");
});

test("every account/course/content endpoint requires a session", async () => {
  const api = request(testApp.app);
  for (const path of ["/api/users/profile", "/api/courses", "/api/users/current/courses",
    "/api/courses/missing/modules", "/api/courses/missing/assignments", "/api/courses/missing/quizzes"]) {
    await api.get(path).expect(401);
  }
  for (const path of ["/api/users/current/courses", "/api/users/current/courses/missing",
    "/api/courses/missing/modules", "/api/courses/missing/assignments"]) {
    await api.post(path).send({}).expect(401);
  }
  for (const path of ["/api/users/missing", "/api/courses/missing", "/api/modules/missing", "/api/assignments/missing"]) {
    await api.put(path).send({}).expect(401);
  }
  for (const path of ["/api/courses/missing", "/api/modules/missing", "/api/assignments/missing",
    "/api/users/current/courses/missing"]) {
    await api.delete(path).expect(401);
  }
});

test("invalid JSON and unknown endpoints return JSON errors", async () => {
  const bad = await request(testApp.app).post("/api/users/signup").set("Content-Type", "application/json").send("{").expect(400);
  assert.equal(typeof bad.body.message, "string");
  const missing = await request(testApp.app).get("/api/unknown").expect(404);
  assert.equal(typeof missing.body.message, "string");
});
