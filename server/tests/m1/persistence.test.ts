import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { password } from "../helpers/fixtures";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("session and saved data survive rebuilding the app and reconnecting to MongoDB", async () => {
  const response = await request(testApp.app).post("/api/users/signup").send({ username: "faculty", password, role: "FACULTY" }).expect(201);
  const authorization = `Bearer ${response.body.token}`;
  const created = await request(testApp.app).post("/api/users/current/courses").set("Authorization", authorization).send({ name: "Persistent" }).expect(201);
  await testApp.restartApp();
  const profile = await request(testApp.app).get("/api/users/profile").set("Authorization", authorization).expect(200);
  assert.equal(profile.body._id, response.body.user._id);
  const courses = await request(testApp.app).get("/api/users/current/courses").set("Authorization", authorization).expect(200);
  assert.equal(courses.body[0]._id, created.body._id);
});
