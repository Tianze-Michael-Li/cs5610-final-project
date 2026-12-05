import { test } from "node:test";
import assert from "node:assert/strict";
import Quiz from "../../Kambaz/Quizzes/model";
import Attempt from "../../Kambaz/Attempts/model";
import { courseFixture } from "../helpers/fixtures";
import { quizFixture, sampleQuestions } from "../helpers/quizzes";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("creating a quiz returns all editor defaults and an empty unpublished quiz", async () => {
  const { faculty, course } = await courseFixture(testApp.app);
  const { body: quiz } = await faculty.agent.post(`/api/courses/${course._id}/quizzes`).send({
    title: "New Quiz", _id: "caller-id", course: "another-course", published: true,
    points: 500, questionCount: 20, questions: sampleQuestions(),
  }).expect(201);
  assert.equal(typeof quiz._id, "string");
  assert.notEqual(quiz._id, "caller-id");
  assert.deepEqual(quiz, {
    _id: quiz._id, course: course._id, title: "New Quiz", published: false,
    points: 0, questionCount: 0, dueAt: null, availableAt: null, availableUntil: null,
    description: "", quizType: "GRADED_QUIZ", assignmentGroup: "QUIZZES", shuffleAnswers: true,
    timeLimit: 20, multipleAttempts: false, attemptLimit: 1, showCorrectAnswers: "NEVER",
    showCorrectAnswersAt: null, accessCode: "", requiresAccessCode: false, oneQuestionAtATime: true,
    webcamRequired: false, lockQuestionsAfterAnswering: false, latestAttempt: null,
  });
  assert.deepEqual((await faculty.agent.get(`/api/quizzes/${quiz._id}/questions`).expect(200)).body, []);
  assert.deepEqual((await faculty.agent.get(`/api/quizzes/${quiz._id}`).expect(200)).body, quiz);
  const list = (await faculty.agent.get(`/api/courses/${course._id}/quizzes`).expect(200)).body;
  assert.equal(list.length, 1);
  assert.equal(list[0]._id, quiz._id);
  assert.equal(list[0].published, false);
  for (const title of ["", "  ", null, 10]) {
    await faculty.agent.post(`/api/courses/${course._id}/quizzes`).send({ title }).expect(400);
  }
});

test("publish-only updates preserve settings and questions; lists remain metadata-only", async () => {
  const { faculty, course, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  const saved = (await faculty.agent.put(path).send({
    title: "Chapter 1", timeLimit: null, accessCode: "lesson-1", questions: sampleQuestions(),
  }).expect(200)).body;
  const questions = (await faculty.agent.get(`${path}/questions`).expect(200)).body;
  for (const published of [true, false]) {
    const updated = (await faculty.agent.put(path).send({ published }).expect(200)).body;
    assert.deepEqual(updated, { ...saved, published });
    assert.deepEqual((await faculty.agent.get(`${path}/questions`)).body, questions);
    const list = (await faculty.agent.get(`/api/courses/${course._id}/quizzes`).expect(200)).body;
    assert.equal(list[0].published, published);
    assert.equal(list[0].points, 5);
    assert.equal(list[0].questionCount, 3);
    assert.ok(!("questions" in list[0]));
    assert.ok(!("accessCode" in list[0]));
  }
});

test("deleting a quiz removes its questions and attempts while preserving another quiz", async () => {
  const { faculty, student, course, quiz } = await quizFixture(testApp.app);
  await faculty.agent.put(`/api/quizzes/${quiz._id}`).send({ questions: sampleQuestions() }).expect(200);
  const { body: other } = await faculty.agent.post(`/api/courses/${course._id}/quizzes`).send({ title: "Keep" }).expect(201);
  await Attempt.create([quiz, other].map((item) => ({
    quiz: item._id, course: course._id, user: student.user._id, score: 0, submittedAt: new Date(),
  })));
  await faculty.agent.delete(`/api/quizzes/${quiz._id}`).expect(204);
  assert.equal(await Quiz.findById(quiz._id), null);
  assert.equal(await Attempt.countDocuments({ quiz: quiz._id }), 0);
  assert.equal(await Attempt.countDocuments({ quiz: other._id }), 1);
  const list = (await faculty.agent.get(`/api/courses/${course._id}/quizzes`).expect(200)).body;
  assert.deepEqual(list.map((item: { _id: string }) => item._id), [other._id]);
  await faculty.agent.get(`/api/quizzes/${quiz._id}`).expect(404);
  await faculty.agent.get(`/api/quizzes/${quiz._id}/questions`).expect(404);
});

test("missing resources return 404 and deleting a course also removes authored quizzes", async () => {
  const { faculty, course, quiz } = await quizFixture(testApp.app);
  await faculty.agent.get("/api/quizzes/missing").expect(404);
  await faculty.agent.get("/api/quizzes/missing/questions").expect(404);
  await faculty.agent.put("/api/quizzes/missing").send({ title: "Missing" }).expect(404);
  await faculty.agent.delete("/api/quizzes/missing").expect(404);
  await faculty.agent.post("/api/courses/missing/quizzes").send({ title: "Missing" }).expect(404);
  await faculty.agent.put(`/api/quizzes/${quiz._id}`).send({ questions: sampleQuestions() }).expect(200);
  await faculty.agent.delete(`/api/courses/${course._id}`).expect(204);
  assert.equal(await Quiz.findById(quiz._id), null);
});
