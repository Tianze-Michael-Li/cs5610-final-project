import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import Attempt from "../../Kambaz/Attempts/model";
import { attemptFixture } from "../helpers/attempts";
import { sampleQuestions } from "../helpers/quizzes";
import { password } from "../helpers/fixtures";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("active questions and submitted answers survive API and MongoDB restarts", async () => {
  const { student, path, answers, quizPath } = await attemptFixture(testApp.app, { timeLimit: 20, shuffleAnswers: true });
  const signin = await request(testApp.app).post("/api/users/signin").send({ username: "student", password }).expect(200);
  const authorization = `Bearer ${signin.body.token}`;
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  await testApp.restartDatabase();
  const restored = (await request(testApp.app).get(`${path}/me`).set("Authorization", authorization).expect(200)).body;
  assert.deepEqual(restored.active, active);
  assert.equal(restored.attemptsUsed, 1);
  const result = (await request(testApp.app).put(`${path}/${active._id}/submit`).set("Authorization", authorization).send({ answers }).expect(200)).body;
  await testApp.restartDatabase();
  assert.deepEqual((await request(testApp.app).get(`${path}/me`).set("Authorization", authorization).expect(200)).body.latest, result);
  assert.deepEqual((await request(testApp.app).get(quizPath).set("Authorization", authorization).expect(200)).body.latestAttempt,
    { score: 6, submittedAt: result.submittedAt });
});

test("faculty edits cannot change an active or submitted attempt's questions, grade or point total", async () => {
  const { student, faculty, path, quizPath, answers } = await attemptFixture(testApp.app, { timeLimit: 20 });
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  await faculty.agent.put(quizPath).send({ questions: sampleQuestions().map((q) => ({ ...q, points: 10 })),
    timeLimit: 1, shuffleAnswers: true, oneQuestionAtATime: true, lockQuestionsAfterAnswering: true,
    showCorrectAnswers: "AFTER_SUBMISSION" }).expect(200);
  assert.deepEqual((await student.agent.get(`${path}/me`).expect(200)).body.active, active);
  const result = (await student.agent.put(`${path}/${active._id}/submit`).send({ answers }).expect(200)).body;
  assert.equal(result.score, 6);
  assert.equal(result.points, 6);
  assert.equal(result.questions[1].correctAnswer, false);
  assert.equal((await student.agent.get(quizPath).expect(200)).body.points, 30);
  assert.deepEqual((await student.agent.get(`${path}/me`).expect(200)).body.latest, result);
});

test("deleting a quiz or course removes its active and submitted attempts", async () => {
  const { student, otherStudent, faculty, path, quizPath, course } = await attemptFixture(testApp.app);
  await otherStudent.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  const first = (await student.agent.post(path).send({}).expect(201)).body;
  await student.agent.put(`${path}/${first._id}/submit`).send({ answers: {} }).expect(200);
  await otherStudent.agent.post(path).send({}).expect(201);
  await faculty.agent.delete(quizPath).expect(204);
  assert.equal(await Attempt.countDocuments(), 0);
  const quiz = (await faculty.agent.post(`/api/courses/${course._id}/quizzes`).send({}).expect(201)).body;
  await faculty.agent.put(`/api/quizzes/${quiz._id}`).send({ published: true, questions: sampleQuestions() }).expect(200);
  await student.agent.post(`/api/quizzes/${quiz._id}/attempts`).send({}).expect(201);
  await faculty.agent.delete(`/api/courses/${course._id}`).expect(204);
  assert.equal(await Attempt.countDocuments(), 0);
});
