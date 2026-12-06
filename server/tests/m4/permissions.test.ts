import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import Attempt from "../../Kambaz/Attempts/model";
import { attemptFixture } from "../helpers/attempts";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("all three endpoints require a signed-in student enrolled in the course", async () => {
  const { faculty, otherFaculty, otherStudent, student, course, path } = await attemptFixture(testApp.app);
  const anonymous = request(testApp.app);
  await anonymous.get(`${path}/me`).expect(401);
  await anonymous.post(path).send({}).expect(401);
  await anonymous.put(`${path}/missing/submit`).send({ answers: {} }).expect(401);
  for (const actor of [faculty, otherFaculty, otherStudent]) {
    await actor.agent.get(`${path}/me`).expect(403);
    await actor.agent.post(path).send({}).expect(403);
    await actor.agent.put(`${path}/missing/submit`).send({ answers: {} }).expect(403);
  }
  await student.agent.delete(`/api/users/current/courses/${course._id}`).expect(204);
  await student.agent.get(`${path}/me`).expect(403);
  await student.agent.post(path).send({}).expect(403);
  await student.agent.put(`${path}/missing/submit`).send({ answers: {} }).expect(403);
  assert.equal(await Attempt.countDocuments(), 0);
});

test("students cannot open unpublished quizzes or request nonexistent quiz or attempt IDs", async () => {
  const { faculty, student, path, quizPath } = await attemptFixture(testApp.app);
  await student.agent.get("/api/quizzes/missing/attempts/me").expect(404);
  await student.agent.post("/api/quizzes/missing/attempts").send({}).expect(404);
  await student.agent.put(`${path}/missing/submit`).send({ answers: {} }).expect(404);
  await faculty.agent.put(quizPath).send({ published: false }).expect(200);
  await student.agent.get(`${path}/me`).expect(403);
  await student.agent.post(path).send({}).expect(403);
  await student.agent.put(`${path}/missing/submit`).send({ answers: {} }).expect(403);
});

test("two students have separate answers and scores, and cannot submit each other's attempt", async () => {
  const { student, otherStudent, course, path, answers } = await attemptFixture(testApp.app);
  await otherStudent.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  const first = (await student.agent.post(path).send({ user: otherStudent.user._id }).expect(201)).body;
  await otherStudent.agent.put(`${path}/${first._id}/submit`).send({ answers }).expect(404);
  assert.equal((await otherStudent.agent.get(`${path}/me`).expect(200)).body.attemptsUsed, 0);
  const second = (await otherStudent.agent.post(path).send({}).expect(201)).body;
  await student.agent.put(`${path}/${first._id}/submit`).send({ answers }).expect(200);
  await otherStudent.agent.put(`${path}/${second._id}/submit`).send({ answers: {} }).expect(200);
  assert.equal((await student.agent.get(`${path}/me`).expect(200)).body.latest.score, 6);
  assert.equal((await otherStudent.agent.get(`${path}/me`).expect(200)).body.latest.score, 0);
  assert.equal(await Attempt.countDocuments({ user: student.user._id }), 1);
  assert.equal(await Attempt.countDocuments({ user: otherStudent.user._id }), 1);
});

test("an expired session cannot submit and signing back in can resume the same attempt", async () => {
  const { student, path, answers } = await attemptFixture(testApp.app);
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  await student.agent.post("/api/users/signout").expect(204);
  await student.agent.put(`${path}/${active._id}/submit`).send({ answers }).expect(401);
  await student.agent.post("/api/users/signin").send({ username: "student", password: "test-password" }).expect(200);
  assert.equal((await student.agent.get(`${path}/me`).expect(200)).body.active._id, active._id);
  await student.agent.put(`${path}/${active._id}/submit`).send({ answers }).expect(200);
});
