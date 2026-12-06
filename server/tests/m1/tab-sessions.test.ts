import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import request from "supertest";
import Session from "../../Kambaz/Sessions/model";
import Enrollment from "../../Kambaz/Enrollments/model";
import { password, register } from "../helpers/fixtures";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("one browser can use two faculty accounts and a student without replacing their sessions", async () => {
  const browser = request.agent(testApp.app);
  const first = await browser.post("/api/users/signup")
    .send({ username: "t1", password, role: "FACULTY" }).expect(201);
  const t1 = `Bearer ${first.body.token}`;
  assert.equal(first.headers["set-cookie"], undefined);
  const course = (await browser.post("/api/users/current/courses").set("Authorization", t1)
    .send({ name: "T1 Course" }).expect(201)).body;

  const second = await browser.post("/api/users/signup")
    .send({ username: "t2", password, role: "FACULTY" }).expect(201);
  const t2 = `Bearer ${second.body.token}`;
  assert.notEqual(first.body.token, second.body.token);
  assert.deepEqual((await browser.get("/api/users/current/courses").set("Authorization", t2).expect(200)).body, []);
  const t2Course = (await browser.post("/api/users/current/courses").set("Authorization", t2)
    .send({ name: "T2 Course" }).expect(201)).body;
  assert.equal(t2Course.owner, second.body.user._id);
  assert.deepEqual((await browser.get("/api/users/current/courses").set("Authorization", t1).expect(200)).body.map((c: { _id: string }) => c._id), [course._id]);
  await browser.put(`/api/courses/${course._id}`).set("Authorization", t2).send({ name: "Other" }).expect(403);

  const student = await browser.post("/api/users/signup")
    .send({ username: "student", password, role: "STUDENT" }).expect(201);
  const studentToken = `Bearer ${student.body.token}`;
  assert.deepEqual((await browser.get("/api/users/current/courses").set("Authorization", studentToken).expect(200)).body, []);
  assert.equal(await Enrollment.countDocuments(), 0);
  await browser.post(`/api/users/current/courses/${course._id}`).set("Authorization", studentToken).expect(204);
  const mine = await browser.get("/api/users/current/courses").set("Authorization", studentToken).expect(200);
  assert.deepEqual(mine.body.map((c: { _id: string }) => c._id), [course._id]);
  assert.equal((await browser.get("/api/users/profile").set("Authorization", t1).expect(200)).body._id, first.body.user._id);

  await browser.post("/api/users/signout").set("Authorization", t2).expect(204);
  await browser.get("/api/users/profile").set("Authorization", t2).expect(401);
  await browser.get("/api/users/profile").set("Authorization", t1).expect(200);
  await browser.get("/api/users/profile").set("Authorization", studentToken).expect(200);
});

test("signing out one session leaves a second login for the same user active", async () => {
  const first = await register(testApp.app, "faculty", "FACULTY");
  const { body } = await request(testApp.app).post("/api/users/signin")
    .send({ username: "faculty", password }).expect(200);
  assert.notEqual(body.token, first.token);
  await first.agent.post("/api/users/signout").expect(204);
  await first.agent.get("/api/users/profile").expect(401);
  const profile = await request(testApp.app).get("/api/users/profile")
    .set("Authorization", `Bearer ${body.token}`).expect(200);
  assert.equal(profile.body._id, first.user._id);
});

test("only token hashes are stored and expired or invalid tokens cannot authenticate", async () => {
  const { agent, user, token } = await register(testApp.app, "student");
  const saved = await Session.findOne({ user: user._id }).lean();
  assert.equal(saved!._id, createHash("sha256").update(token).digest("hex"));
  assert.equal(JSON.stringify(saved).includes(token), false);
  assert.ok(saved!.expiresAt.getTime() > Date.now());
  await Session.updateOne({ user: user._id }, { expiresAt: new Date(Date.now() - 1000) });
  await agent.get("/api/users/profile").expect(401);
  for (const authorization of ["Bearer wrong-token", `Bearer ${user._id}`, `Basic ${token}`]) {
    await request(testApp.app).get("/api/users/profile").set("Authorization", authorization).expect(401);
  }
  await request(testApp.app).get("/api/users/profile").set("Cookie", `kambaz.sid=${token}`).expect(401);
});
