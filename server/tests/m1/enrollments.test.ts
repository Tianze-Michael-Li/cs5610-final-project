import { test } from "node:test";
import assert from "node:assert/strict";
import Course from "../../Kambaz/Courses/model";
import Enrollment from "../../Kambaz/Enrollments/model";
import { courseFixture } from "../helpers/fixtures";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("faculty only see their own courses; students can browse and enroll", async () => {
  const { faculty, otherFaculty, student, otherStudent, course } = await courseFixture(testApp.app);
  assert.equal((await faculty.agent.get("/api/users/current/courses")).body.length, 1);
  assert.deepEqual((await otherFaculty.agent.get("/api/users/current/courses")).body, []);
  assert.deepEqual((await student.agent.get("/api/users/current/courses")).body, []);
  assert.equal((await student.agent.get("/api/courses")).body[0]._id, course._id);
  await student.agent.post(`/api/users/current/courses/${course._id}`).send({ user: otherStudent.user._id }).expect(204);
  assert.equal((await student.agent.get("/api/users/current/courses")).body[0]._id, course._id);
  assert.deepEqual((await otherStudent.agent.get("/api/users/current/courses")).body, []);
});

test("enrollment is idempotent and unenrollment removes access without deleting the course", async () => {
  const { student, course } = await courseFixture(testApp.app);
  await Promise.all([1, 2].map(() => student.agent.post(`/api/users/current/courses/${course._id}`).expect(204)));
  assert.equal(await Enrollment.countDocuments(), 1);
  await student.agent.get(`/api/courses/${course._id}/quizzes`).expect(200);
  await student.agent.delete(`/api/users/current/courses/${course._id}`).expect(204);
  await student.agent.delete(`/api/users/current/courses/${course._id}`).expect(204);
  assert.deepEqual((await student.agent.get("/api/users/current/courses")).body, []);
  await student.agent.get(`/api/courses/${course._id}/quizzes`).expect(403);
  assert.equal(await Course.countDocuments(), 1);
});

test("enrollment rejects nonexistent courses and faculty accounts", async () => {
  const { faculty, student, course } = await courseFixture(testApp.app);
  await student.agent.post("/api/users/current/courses/missing").expect(404);
  await faculty.agent.post(`/api/users/current/courses/${course._id}`).expect(403);
});
