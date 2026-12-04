import { test } from "node:test";
import assert from "node:assert/strict";
import Assignment from "../../Kambaz/Assignments/model";
import { courseFixture } from "../helpers/fixtures";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("assignment CRUD saves all retained editor settings", async () => {
  const { faculty, course } = await courseFixture(testApp.app);
  const settings = {
    title: "A1", description: "Practice HTML", points: 75, due: "2026-12-06T23:59",
    available: "2026-12-01T00:00", availableUntil: "2026-12-07T00:00",
    group: "ASSIGNMENTS", displayGradeAs: "Percentage", submissionType: "Online",
    textEntry: true, websiteUrl: false, mediaRecordings: false, studentAnnotation: true,
    fileUploads: true, assignTo: "Everyone",
  };
  const created = await faculty.agent.post(`/api/courses/${course._id}/assignments`)
    .send({ ...settings, _id: "0", course: "forged" }).expect(201);
  const id = created.body._id;
  assert.notEqual(id, "0");
  assert.equal(created.body.course, course._id);
  for (const [key, value] of Object.entries(settings)) assert.equal(created.body[key], value);
  const updated = await faculty.agent.put(`/api/assignments/${id}`)
    .send({ title: "A2", points: 80, course: "forged" }).expect(200);
  assert.equal(updated.body.title, "A2");
  assert.equal(updated.body.course, course._id);
  assert.equal(updated.body.fileUploads, true);
  assert.equal((await faculty.agent.get(`/api/courses/${course._id}/assignments`)).body[0].points, 80);
  await faculty.agent.delete(`/api/assignments/${id}`).expect(204);
  assert.deepEqual((await faculty.agent.get(`/api/courses/${course._id}/assignments`)).body, []);
});

test("only the owning faculty can edit assignments; enrolled students can read them", async () => {
  const { faculty, otherFaculty, student, otherStudent, course } = await courseFixture(testApp.app);
  await student.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  const assignment = await Assignment.create({ course: course._id, title: "A1" });

  await student.agent.get(`/api/courses/${course._id}/assignments`).expect(200);
  for (const actor of [otherFaculty, otherStudent]) {
    await actor.agent.get(`/api/courses/${course._id}/assignments`).expect(403);
  }
  for (const actor of [student, otherFaculty, otherStudent]) {
    await actor.agent.post(`/api/courses/${course._id}/assignments`).send({ title: "No" }).expect(403);
    await actor.agent.put(`/api/assignments/${assignment._id}`).send({ title: "No" }).expect(403);
    await actor.agent.delete(`/api/assignments/${assignment._id}`).expect(403);
  }
  const response = await faculty.agent.get(`/api/courses/${course._id}/assignments`).expect(200);
  assert.equal(response.body[0].title, "A1");
});

test("invalid assignments and nonexistent resources return 400/404", async () => {
  const { faculty, course } = await courseFixture(testApp.app);
  await faculty.agent.post(`/api/courses/${course._id}/assignments`).send({ title: "A1", points: -1 }).expect(400);
  await faculty.agent.put("/api/assignments/missing").send({}).expect(404);
  await faculty.agent.delete("/api/assignments/missing").expect(404);
  await faculty.agent.get("/api/courses/missing/assignments").expect(404);
});
