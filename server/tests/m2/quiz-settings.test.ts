import { test } from "node:test";
import assert from "node:assert/strict";
import { quizFixture } from "../helpers/quizzes";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("settings and timezone-aware dates round-trip; omitted fields keep their saved values", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  const settings = {
    title: "  Week 2  ", description: "<p><strong>Read carefully.</strong></p>",
    quizType: "PRACTICE_QUIZ", assignmentGroup: "EXAMS", shuffleAnswers: false, timeLimit: null,
    multipleAttempts: true, attemptLimit: 3, showCorrectAnswers: "AT_DATE",
    showCorrectAnswersAt: "2026-12-10T12:00:00-05:00", accessCode: "week-2",
    oneQuestionAtATime: false, webcamRequired: true, lockQuestionsAfterAnswering: true,
    dueAt: "2026-12-06T18:00:00-05:00", availableAt: "2026-12-01T12:00:00Z", availableUntil: "2026-12-08T12:00:00Z",
  };
  const saved = (await faculty.agent.put(path).send(settings).expect(200)).body;
  assert.deepEqual(saved, { ...quiz, ...settings, title: "Week 2", requiresAccessCode: true,
    showCorrectAnswersAt: "2026-12-10T17:00:00.000Z", dueAt: "2026-12-06T23:00:00.000Z",
    availableAt: "2026-12-01T12:00:00.000Z", availableUntil: "2026-12-08T12:00:00.000Z" });
  assert.deepEqual((await faculty.agent.get(path).expect(200)).body, saved);
  const renamed = (await faculty.agent.put(path).send({ title: "Renamed" }).expect(200)).body;
  assert.deepEqual(renamed, { ...saved, title: "Renamed" });
  const cleared = (await faculty.agent.put(path).send({ dueAt: null, accessCode: "" }).expect(200)).body;
  assert.equal(cleared.dueAt, null);
  assert.equal(cleared.accessCode, "");
  assert.equal(cleared.requiresAccessCode, false);
  assert.equal(cleared.timeLimit, null);
});

test("disabling multiple attempts and scheduled answers clears the dependent settings", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  await faculty.agent.put(path).send({ multipleAttempts: true, attemptLimit: 4,
    showCorrectAnswers: "AT_DATE", showCorrectAnswersAt: "2026-12-10T12:00:00Z" }).expect(200);
  const saved = (await faculty.agent.put(path).send({ multipleAttempts: false, showCorrectAnswers: "AFTER_SUBMISSION" }).expect(200)).body;
  assert.equal(saved.attemptLimit, 1);
  assert.equal(saved.showCorrectAnswersAt, null);
});

test("invalid settings return 400 without changing the quiz", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  const cases = [
    { title: " " }, { title: null }, { description: [] }, { accessCode: 123 },
    { quizType: "OTHER" }, { assignmentGroup: "OTHER" }, { showCorrectAnswers: "OTHER" },
    { published: "true" }, { shuffleAnswers: 1 }, { multipleAttempts: "false" },
    { oneQuestionAtATime: null }, { webcamRequired: 1 }, { lockQuestionsAfterAnswering: [] },
    { timeLimit: 0 }, { timeLimit: 1.5 }, { timeLimit: "20" }, { attemptLimit: 0 }, { attemptLimit: 1.5 },
    { dueAt: "not-a-date" }, { dueAt: "2026-12-01" }, { dueAt: "2026-12-01T10:00:00" },
    { availableAt: "2026-12-05T00:00:00Z", availableUntil: "2026-12-04T00:00:00Z" },
    { showCorrectAnswers: "AT_DATE", showCorrectAnswersAt: null }, { showCorrectAnswers: "AFTER_DUE_DATE" },
  ];
  for (const fields of cases) {
    const response = await faculty.agent.put(path).send(fields).expect(400);
    assert.equal(typeof response.body.message, "string");
    assert.deepEqual((await faculty.agent.get(path).expect(200)).body, quiz);
  }
  await faculty.agent.put(path).send([]).expect(400);
});

test("date validation uses saved settings when updating only one date", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  await faculty.agent.put(path).send({ availableAt: "2026-12-01T00:00:00Z", availableUntil: "2026-12-05T00:00:00Z",
    showCorrectAnswers: "AFTER_DUE_DATE", dueAt: "2026-12-10T00:00:00Z" }).expect(200);
  await faculty.agent.put(path).send({ availableAt: "2026-12-06T00:00:00Z" }).expect(400);
  await faculty.agent.put(path).send({ dueAt: null }).expect(400);
  await faculty.agent.put(path).send({ availableUntil: null, showCorrectAnswers: "NEVER", dueAt: null }).expect(200);
});

test("request bodies cannot reassign quiz identity, course, or derived totals", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const saved = (await faculty.agent.put(`/api/quizzes/${quiz._id}`).send({
    _id: "changed", course: "changed", owner: "another-user", points: 1000, questionCount: 100,
  }).expect(200)).body;
  assert.deepEqual(saved, quiz);
});
