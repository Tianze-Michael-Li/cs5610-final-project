import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import Course from "../../Kambaz/Courses/model";
import Module from "../../Kambaz/Modules/model";
import Assignment from "../../Kambaz/Assignments/model";
import Quiz from "../../Kambaz/Quizzes/model";
import Attempt from "../../Kambaz/Attempts/model";
import { register, courseFixture, password } from "../helpers/fixtures";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("new users have empty My Courses; faculty creation generates an ID and saves ownership", async () => {
  const faculty = await register(testApp.app, "faculty", "FACULTY");
  assert.deepEqual((await faculty.agent.get("/api/users/current/courses").expect(200)).body, []);
  const { body } = await faculty.agent.post("/api/users/current/courses")
    .send({ _id: "0", owner: "forged", name: "Course", startDate: "2026-09-01" }).expect(201);
  assert.notEqual(body._id, "0");
  assert.equal(body.owner, faculty.user._id);
  assert.equal(body.startDate, "2026-09-01");
  const mine = await faculty.agent.get("/api/users/current/courses").expect(200);
  assert.equal(mine.body.length, 1);
  assert.equal(mine.body[0]._id, body._id);
  const freshLogin = request.agent(testApp.app);
  await freshLogin.post("/api/users/signin").send({ username: "faculty", password }).expect(200);
  assert.equal((await freshLogin.get("/api/users/current/courses")).body[0]._id, body._id);
});

test("students cannot create or edit courses, and other faculty cannot modify ownership", async () => {
  const { faculty, otherFaculty, student, course } = await courseFixture(testApp.app);
  await student.agent.post("/api/users/current/courses").send({ name: "Forbidden" }).expect(403);
  for (const actor of [student, otherFaculty]) {
    await actor.agent.put(`/api/courses/${course._id}`).send({ name: "Forbidden" }).expect(403);
    await actor.agent.delete(`/api/courses/${course._id}`).expect(403);
  }
  const updated = await faculty.agent.put(`/api/courses/${course._id}`)
    .send({ name: "Updated", owner: otherFaculty.user._id, _id: "forged" }).expect(200);
  assert.equal(updated.body.name, "Updated");
  assert.equal(updated.body.owner, faculty.user._id);
  assert.equal(updated.body._id, course._id);
  assert.equal(updated.body.number, "CS5610");
});

test("course validation and nonexistent resources return 400/404", async () => {
  const { faculty, course } = await courseFixture(testApp.app);
  await faculty.agent.post("/api/users/current/courses").send({ name: " " }).expect(400);
  await faculty.agent.put(`/api/courses/${course._id}`).send({ credits: -1 }).expect(400);
  await faculty.agent.put("/api/courses/missing").send({ name: "Missing" }).expect(404);
  await faculty.agent.delete("/api/courses/missing").expect(404);
});

test("deleting a course removes its related data and preserves another course", async () => {
  const { faculty, student, course } = await courseFixture(testApp.app);
  const other = await Course.create({ name: "Keep", owner: faculty.user._id });
  await student.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  await Module.create({ course: course._id, name: "Week 1" });
  await Module.create({ course: other._id, name: "Keep" });
  await Assignment.create({ course: course._id, title: "A1" });
  const quiz = await Quiz.create({ course: course._id, title: "Quiz" });
  await Attempt.create({ course: course._id, quiz: quiz._id, user: student.user._id, score: 0, submittedAt: new Date() });
  await faculty.agent.delete(`/api/courses/${course._id}`).expect(204);
  for (const collection of ["courses", "enrollments", "modules", "assignments", "quizzes", "attempts"]) {
    assert.equal(await mongoose.connection.db!.collection<{ _id: string; course?: string }>(collection).countDocuments(
      collection === "courses" ? { _id: course._id } : { course: course._id },
    ), 0);
  }
  assert.equal(await Module.countDocuments({ course: other._id }), 1);
  assert.equal(await Course.countDocuments(), 1);
});
