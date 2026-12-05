import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Quiz from "../../Kambaz/Quizzes/model";
import Attempt from "../../Kambaz/Attempts/model";
import { courseFixture } from "../helpers/fixtures";
import { multipleChoiceQuestion, trueFalseQuestion } from "../helpers/quizzes";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("new courses return an empty quiz list; missing courses return 404", async () => {
  const { faculty, course } = await courseFixture(testApp.app);
  assert.deepEqual((await faculty.agent.get(`/api/courses/${course._id}/quizzes`).expect(200)).body, []);
  await faculty.agent.get("/api/courses/missing/quizzes").expect(404);
});

test("quiz lists are readable only by the owner or enrolled students", async () => {
  const { faculty, otherFaculty, student, otherStudent, course } = await courseFixture(testApp.app);
  await student.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  await faculty.agent.get(`/api/courses/${course._id}/quizzes`).expect(200);
  await student.agent.get(`/api/courses/${course._id}/quizzes`).expect(200);
  for (const actor of [otherFaculty, otherStudent]) {
    await actor.agent.get(`/api/courses/${course._id}/quizzes`).expect(403);
  }
});

test("faculty see drafts; students see only published quizzes for their enrolled course", async () => {
  const { faculty, student, course } = await courseFixture(testApp.app);
  await student.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  const draft = await Quiz.create({ course: course._id, title: "Draft" });
  await Quiz.create({ course: course._id, title: "Published", published: true, points: 10, questionCount: 2,
    questions: [{ ...multipleChoiceQuestion(), points: 5 }, { ...trueFalseQuestion(), points: 5 }] });
  await Quiz.create({ course: "another-course", title: "Unrelated", published: true });
  assert.equal(draft.published, false);
  const teacherList = (await faculty.agent.get(`/api/courses/${course._id}/quizzes`).expect(200)).body;
  assert.equal(teacherList.length, 2);
  assert.ok(teacherList.every((quiz: { latestAttempt: unknown }) => quiz.latestAttempt === null));
  const studentList = (await student.agent.get(`/api/courses/${course._id}/quizzes`).expect(200)).body;
  assert.equal(studentList.length, 1);
  assert.equal(studentList[0].title, "Published");
  assert.equal(studentList[0].latestAttempt, null);
  assert.equal(studentList[0].availableAt, null);
});

test("only the current student's latest score is returned, including zero", async () => {
  const { faculty, student, otherStudent, course } = await courseFixture(testApp.app);
  for (const actor of [student, otherStudent]) await actor.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  const quiz = await Quiz.create({ course: course._id, title: "Quiz", published: true, points: 10, questionCount: 2,
    questions: [{ ...multipleChoiceQuestion(), points: 5 }, { ...trueFalseQuestion(), points: 5 }] });
  await Attempt.create([
    { quiz: quiz._id, course: course._id, user: student.user._id, score: 9, submittedAt: "2026-12-01T12:00:00Z" },
    { quiz: quiz._id, course: course._id, user: student.user._id, score: 0, submittedAt: "2026-12-02T12:00:00Z" },
    { quiz: quiz._id, course: course._id, user: otherStudent.user._id, score: 8, submittedAt: "2026-12-03T12:00:00Z" },
  ]);
  const first = (await student.agent.get(`/api/courses/${course._id}/quizzes`)).body[0];
  assert.deepEqual(first.latestAttempt, { score: 0, submittedAt: "2026-12-02T12:00:00.000Z" });
  const second = (await otherStudent.agent.get(`/api/courses/${course._id}/quizzes`)).body[0];
  assert.equal(second.latestAttempt.score, 8);
  assert.equal((await faculty.agent.get(`/api/courses/${course._id}/quizzes`)).body[0].latestAttempt, null);
});

test("quiz list responses contain only metadata, even if stored records have answer keys", async () => {
  const { faculty, course } = await courseFixture(testApp.app);
  const quiz = await Quiz.create({ course: course._id, title: "Quiz", dueAt: "2026-12-06T18:00:00-05:00" });
  await mongoose.connection.db!.collection<{ _id: string; correctAnswers: string[]; accessCode: string }>("quizzes")
    .updateOne({ _id: quiz._id }, { $set: { correctAnswers: ["secret"], accessCode: "hidden" } });
  const row = (await faculty.agent.get(`/api/courses/${course._id}/quizzes`).expect(200)).body[0];
  assert.deepEqual(Object.keys(row).sort(), [
    "_id", "course", "title", "published", "points", "questionCount",
    "dueAt", "availableAt", "availableUntil", "latestAttempt",
  ].sort());
  assert.equal(row.dueAt, "2026-12-06T23:00:00.000Z");
});
