import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { password } from "../helpers/fixtures";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("session and saved data survive rebuilding the app and reconnecting to MongoDB", async () => {
  const response = await request(testApp.app).post("/api/users/signup").send({ username: "faculty", password, role: "FACULTY" }).expect(201);
  const cookie = String(response.headers["set-cookie"][0]).split(";")[0];
  const created = await request(testApp.app).post("/api/users/current/courses").set("Cookie", cookie).send({ name: "Persistent" }).expect(201);
  await testApp.restartApp();
  const profile = await request(testApp.app).get("/api/users/profile").set("Cookie", cookie).expect(200);
  assert.equal(profile.body._id, response.body._id);
  const courses = await request(testApp.app).get("/api/users/current/courses").set("Cookie", cookie).expect(200);
  assert.equal(courses.body[0]._id, created.body._id);
});
