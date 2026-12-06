import { test } from "node:test";
import assert from "node:assert/strict";
import Attempt from "../../Kambaz/Attempts/model";
import Quiz from "../../Kambaz/Quizzes/model";
import { attemptExpired, startRestriction, submissionGraceMs } from "../../Kambaz/Attempts/dao";
import { attemptFixture } from "../helpers/attempts";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("not-yet-open, closed and empty quizzes refuse starts without using a slot", async () => {
  const { faculty, student, path, quizPath } = await attemptFixture(testApp.app);
  const future = new Date(Date.now() + 86400000).toISOString();
  const past = new Date(Date.now() - 86400000).toISOString();
  for (const changes of [
    { availableAt: future },
    { availableAt: null, availableUntil: past },
    { availableUntil: null, questions: [] },
  ]) {
    await faculty.agent.put(quizPath).send(changes).expect(200);
    assert.equal((await student.agent.get(`${path}/me`).expect(200)).body.canStart, false);
    await student.agent.post(path).send({}).expect(409);
  }
  assert.equal(await Attempt.countDocuments(), 0);
});

test("access codes are checked without leaking the code or consuming an attempt", async () => {
  const { student, path } = await attemptFixture(testApp.app, { accessCode: "class-code" });
  const status = (await student.agent.get(`${path}/me`).expect(200)).body;
  assert.equal(status.requiresAccessCode, true);
  assert.ok(!JSON.stringify(status).includes("class-code"));
  await student.agent.post(path).send({ accessCode: 42 }).expect(400);
  await student.agent.post(path).send({ accessCode: "wrong" }).expect(403);
  await student.agent.post(path).send({}).expect(403);
  await student.agent.post(path).send([]).expect(400);
  assert.equal(await Attempt.countDocuments(), 0);
  await student.agent.post(path).send({ accessCode: "class-code" }).expect(201);
});

test("availability includes the opening instant, excludes the closing instant, and ignores due date", async () => {
  const fixture = await attemptFixture(testApp.app);
  const quiz = (await Quiz.findById(fixture.quiz._id).lean())!;
  const now = new Date("2026-12-05T12:00:00Z");
  assert.equal(startRestriction({ ...quiz, availableAt: now, dueAt: new Date(now.getTime() - 1000) }, 0, now), null);
  assert.equal(startRestriction({ ...quiz, availableUntil: now }, 0, now), "This quiz is closed.");
  const active = (await fixture.student.agent.post(fixture.path).send({}).expect(201)).body;
  const attempt = (await Attempt.findById(active._id).lean())!;
  assert.equal(attemptExpired({ ...attempt, expiresAt: now }, new Date(now.getTime() + submissionGraceMs)), false);
  assert.equal(attemptExpired({ ...attempt, expiresAt: now }, new Date(now.getTime() + submissionGraceMs + 1)), true);
});

test("the deadline is capped by Until and automatic submissions get a five-second delivery window", async () => {
  const until = new Date(Date.now() + 60000).toISOString();
  const { student, path, answers } = await attemptFixture(testApp.app, { timeLimit: 20, availableUntil: until });
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  assert.equal(active.expiresAt, until);
  await Attempt.updateOne({ _id: active._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await student.agent.put(`${path}/${active._id}/submit`).send({ answers }).expect(200)).body.score, 6);
});

test("a late submission settles once as unanswered; retries cannot change that result", async () => {
  const { student, path, answers } = await attemptFixture(testApp.app);
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  await Attempt.updateOne({ _id: active._id }, { $set: { expiresAt: new Date(Date.now() - 10000) } });
  await student.agent.put(`${path}/${active._id}/submit`).send({ answers }).expect(410);
  const status = (await student.agent.get(`${path}/me`).expect(200)).body;
  assert.equal(status.active, null);
  assert.equal(status.latest.score, 0);
  assert.ok(status.latest.questions.every((row: { answer: unknown }) => row.answer === null));
  assert.equal(status.attemptsUsed, 1);
  assert.equal(status.canStart, false);
  assert.deepEqual((await student.agent.put(`${path}/${active._id}/submit`).send({ answers }).expect(200)).body, status.latest);
});

test("status settles abandoned attempts and closed quizzes keep their submitted result readable", async () => {
  const { student, faculty, path, quizPath } = await attemptFixture(testApp.app);
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  await Attempt.updateOne({ _id: active._id }, { $set: { expiresAt: new Date(Date.now() - 10000) } });
  await faculty.agent.put(quizPath).send({ availableUntil: new Date(Date.now() - 1000).toISOString() }).expect(200);
  const status = (await student.agent.get(`${path}/me`).expect(200)).body;
  assert.equal(status.active, null);
  assert.equal(status.latest.score, 0);
  assert.equal(status.canStart, false);
  assert.deepEqual((await student.agent.get(`${path}/me`).expect(200)).body.latest, status.latest);
  await student.agent.post(path).send({}).expect(409);
  assert.equal(await Attempt.countDocuments(), 1);
});

test("correct answers are released only by the current visibility policy, using the saved answer key", async () => {
  const { student, faculty, path, quizPath, answers } = await attemptFixture(testApp.app);
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  const result = (await student.agent.put(`${path}/${active._id}/submit`).send({ answers }).expect(200)).body;
  assert.ok(result.questions.every((row: object) => !("correctAnswer" in row)));
  const past = new Date(Date.now() - 86400000).toISOString();
  const future = new Date(Date.now() + 86400000).toISOString();
  const policies = [
    { settings: { showCorrectAnswers: "AFTER_SUBMISSION" }, revealed: true },
    { settings: { showCorrectAnswers: "AFTER_DUE_DATE", dueAt: future }, revealed: false },
    { settings: { showCorrectAnswers: "AFTER_DUE_DATE", dueAt: past }, revealed: true },
    { settings: { showCorrectAnswers: "AT_DATE", showCorrectAnswersAt: future }, revealed: false },
    { settings: { showCorrectAnswers: "AT_DATE", showCorrectAnswersAt: past }, revealed: true },
    { settings: { showCorrectAnswers: "NEVER" }, revealed: false },
  ];
  for (const { settings, revealed } of policies) {
    await faculty.agent.put(quizPath).send(settings).expect(200);
    const latest = (await student.agent.get(`${path}/me`).expect(200)).body.latest;
    assert.ok(latest.questions.every((row: object) => ("correctAnswer" in row) === revealed));
    assert.equal(latest.score, 6);
  }
});
