import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { password } from "../helpers/fixtures";
import { quizFixture, sampleQuestions, trueFalseQuestion } from "../helpers/quizzes";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("settings, ordered questions, and session survive restarting both the API and MongoDB", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  const signedIn = await request(testApp.app).post("/api/users/signin").send({ username: "faculty", password }).expect(200);
  const cookie = String(signedIn.headers["set-cookie"][0]).split(";")[0];
  const saved = (await faculty.agent.put(path).send({ title: "Persistent quiz", published: true,
    description: "<p><strong>Instructions</strong></p>", multipleAttempts: true, attemptLimit: 3,
    timeLimit: 30, accessCode: "keep-code", questions: sampleQuestions() }).expect(200)).body;
  const questions = (await faculty.agent.get(`${path}/questions`).expect(200)).body;
  await testApp.restartDatabase();
  assert.deepEqual((await request(testApp.app).get(path).set("Cookie", cookie).expect(200)).body, saved);
  assert.deepEqual((await request(testApp.app).get(`${path}/questions`).set("Cookie", cookie).expect(200)).body, questions);
});

test("a failed aggregate save leaves settings, publication, and all questions unchanged after restart", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  const saved = (await faculty.agent.put(path).send({ title: "Keep this", questions: sampleQuestions() }).expect(200)).body;
  const questions = (await faculty.agent.get(`${path}/questions`).expect(200)).body;
  await faculty.agent.put(path).send({ title: "Discard this", published: true, timeLimit: 60,
    questions: [...questions, { ...trueFalseQuestion(), points: -1 }] }).expect(400);
  await testApp.restartApp();
  const reader = request.agent(testApp.app);
  await reader.post("/api/users/signin").send({ username: "faculty", password }).expect(200);
  assert.deepEqual((await reader.get(path).expect(200)).body, saved);
  assert.deepEqual((await reader.get(`${path}/questions`).expect(200)).body, questions);
});
