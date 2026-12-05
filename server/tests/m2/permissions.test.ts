import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import Attempt from "../../Kambaz/Attempts/model";
import { quizFixture, sampleQuestions } from "../helpers/quizzes";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("all authoring and detail endpoints require a session", async () => {
  const api = request(testApp.app);
  await api.post("/api/courses/missing/quizzes").send({ title: "Quiz" }).expect(401);
  await api.get("/api/quizzes/missing").expect(401);
  await api.get("/api/quizzes/missing/questions").expect(401);
  await api.put("/api/quizzes/missing").send({ published: true }).expect(401);
  await api.delete("/api/quizzes/missing").expect(401);
});

test("only the owning faculty can create, edit, delete, or read answer keys", async () => {
  const { faculty, otherFaculty, student, otherStudent, course, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  await student.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  for (const actor of [otherFaculty, student, otherStudent]) {
    await actor.agent.post(`/api/courses/${course._id}/quizzes`).send({ title: "Unauthorized" }).expect(403);
    await actor.agent.get(`${path}/questions`).expect(403);
    await actor.agent.put(path).send({ published: true, questions: sampleQuestions() }).expect(403);
    await actor.agent.delete(path).expect(403);
    await actor.agent.get(path).expect(403);
  }
  assert.deepEqual((await faculty.agent.get(path).expect(200)).body, quiz);
});

test("enrolled students can read published details without access codes or answer keys", async () => {
  const { faculty, student, otherStudent, otherFaculty, course, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  await student.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  await faculty.agent.put(path).send({ published: true, questions: sampleQuestions(), accessCode: "private-passcode",
    availableAt: "2030-01-01T00:00:00Z", availableUntil: "2030-02-01T00:00:00Z" }).expect(200);
  const details = (await student.agent.get(path).expect(200)).body;
  assert.equal(details.requiresAccessCode, true);
  assert.equal(details.points, 5);
  assert.equal(details.questionCount, 3);
  for (const key of ["accessCode", "questions", "answers", "correctChoiceId", "correctAnswer"]) assert.ok(!(key in details));
  assert.ok(!JSON.stringify(details).includes("private-passcode"));
  await student.agent.get(`${path}/questions`).expect(403);
  await otherStudent.agent.get(path).expect(403);
  await otherFaculty.agent.get(path).expect(403);
  await faculty.agent.put(path).send({ published: false }).expect(200);
  await student.agent.get(path).expect(403);
  await faculty.agent.put(path).send({ published: true }).expect(200);
  await student.agent.delete(`/api/users/current/courses/${course._id}`).expect(204);
  await student.agent.get(path).expect(403);
});

test("details show only the current student's latest attempt, including a zero score", async () => {
  const { faculty, student, otherStudent, course, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  await faculty.agent.put(path).send({ published: true, questions: sampleQuestions() }).expect(200);
  for (const actor of [student, otherStudent]) await actor.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  await Attempt.create([
    { quiz: quiz._id, course: course._id, user: student.user._id, score: 4, submittedAt: "2026-12-01T12:00:00Z" },
    { quiz: quiz._id, course: course._id, user: student.user._id, score: 0, submittedAt: "2026-12-02T12:00:00Z" },
    { quiz: quiz._id, course: course._id, user: otherStudent.user._id, score: 3, submittedAt: "2026-12-03T12:00:00Z" },
  ]);
  assert.deepEqual((await student.agent.get(path)).body.latestAttempt, { score: 0, submittedAt: "2026-12-02T12:00:00.000Z" });
  assert.equal((await otherStudent.agent.get(path)).body.latestAttempt.score, 3);
  assert.equal((await faculty.agent.get(path)).body.latestAttempt, null);
});
