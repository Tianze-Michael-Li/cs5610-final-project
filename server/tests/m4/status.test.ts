import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Attempt from "../../Kambaz/Attempts/model";
import { attemptFixture } from "../helpers/attempts";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("status starts empty and an active attempt never appears as a submitted score", async () => {
  const { student, path, quizPath, course } = await attemptFixture(testApp.app);
  assert.deepEqual((await student.agent.get(`${path}/me`).expect(200)).body, {
    attemptsUsed: 0, attemptLimit: 1, canStart: true, reason: null,
    requiresAccessCode: false, active: null, latest: null,
  });
  assert.equal(await Attempt.countDocuments(), 0);
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  const status = (await student.agent.get(`${path}/me`).expect(200)).body;
  assert.equal(status.attemptsUsed, 1);
  assert.equal(status.canStart, false);
  assert.equal(status.latest, null);
  assert.deepEqual(status.active, active);
  assert.equal((await student.agent.get(quizPath).expect(200)).body.latestAttempt, null);
  assert.equal((await student.agent.get(`/api/courses/${course._id}/quizzes`).expect(200)).body[0].latestAttempt, null);
});

test("only the latest submitted result is shown, including zero, while a retake is active", async () => {
  const { student, path, quizPath, course, answers } = await attemptFixture(testApp.app, { multipleAttempts: true, attemptLimit: 2 });
  const first = (await student.agent.post(path).send({}).expect(201)).body;
  const result = (await student.agent.put(`${path}/${first._id}/submit`).send({ answers }).expect(200)).body;
  const second = (await student.agent.post(path).send({}).expect(201)).body;
  let status = (await student.agent.get(`${path}/me`).expect(200)).body;
  assert.deepEqual(status.latest, result);
  assert.equal(status.active._id, second._id);
  const latest = (await student.agent.put(`${path}/${second._id}/submit`).send({ answers: {} }).expect(200)).body;
  status = (await student.agent.get(`${path}/me`).expect(200)).body;
  assert.deepEqual(status.latest, latest);
  assert.equal(status.latest.score, 0);
  assert.equal(status.active, null);
  assert.equal(status.attemptsUsed, 2);
  assert.equal(status.canStart, false);
  const summary = { score: 0, submittedAt: latest.submittedAt };
  assert.deepEqual((await student.agent.get(quizPath).expect(200)).body.latestAttempt, summary);
  assert.deepEqual((await student.agent.get(`/api/courses/${course._id}/quizzes`).expect(200)).body[0].latestAttempt, summary);
  await student.agent.put(`${path}/${first._id}/submit`).send({ answers }).expect(409);
});

test("legacy scores retain their date and count toward the limit without fabricated answers", async () => {
  const { student, path, quizPath, course, quiz, answers } = await attemptFixture(testApp.app, { multipleAttempts: true, attemptLimit: 2 });
  const submittedAt = new Date("2026-01-01T12:00:00Z");
  const legacy = { _id: "legacy", quiz: quiz._id, course: course._id,
    user: student.user._id, score: 0, submittedAt };
  await mongoose.connection.db!.collection<typeof legacy>("attempts").insertOne(legacy);
  let status = (await student.agent.get(`${path}/me`).expect(200)).body;
  assert.equal(status.latest, null);
  assert.equal(status.attemptsUsed, 1);
  assert.equal(status.canStart, true);
  assert.deepEqual((await student.agent.get(quizPath).expect(200)).body.latestAttempt,
    { score: 0, submittedAt: submittedAt.toISOString() });
  await student.agent.put(`${path}/legacy/submit`).send({ answers }).expect(409);
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  await student.agent.put(`${path}/${active._id}/submit`).send({ answers }).expect(200);
  status = (await student.agent.get(`${path}/me`).expect(200)).body;
  assert.equal(status.latest.score, 6);
  assert.equal(status.attemptsUsed, 2);
  assert.equal(status.canStart, false);
});
