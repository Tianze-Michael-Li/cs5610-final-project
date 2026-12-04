import { test } from "node:test";
import assert from "node:assert/strict";
import Module from "../../Kambaz/Modules/model";
import { courseFixture } from "../helpers/fixtures";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("module CRUD preserves the client shape and keeps the server's course ID", async () => {
  const { faculty, course } = await courseFixture(testApp.app);
  const { body: module } = await faculty.agent.post(`/api/courses/${course._id}/modules`)
    .send({ _id: "0", course: "forged", name: "Week 1", description: "HTML" }).expect(201);
  assert.notEqual(module._id, "0");
  assert.equal(module.course, course._id);
  assert.deepEqual(module.lessons, []);
  const updated = await faculty.agent.put(`/api/modules/${module._id}`)
    .send({ name: "Week 2", course: "forged", _id: "forged", editing: true }).expect(200);
  assert.equal(updated.body.name, "Week 2");
  assert.equal(updated.body.course, course._id);
  assert.equal(updated.body.editing, undefined);
  assert.equal((await faculty.agent.get(`/api/courses/${course._id}/modules`)).body[0].name, "Week 2");
  await faculty.agent.delete(`/api/modules/${module._id}`).expect(204);
  assert.deepEqual((await faculty.agent.get(`/api/courses/${course._id}/modules`)).body, []);
});

test("only the owning faculty can edit modules; enrolled students can read them", async () => {
  const { faculty, otherFaculty, student, otherStudent, course } = await courseFixture(testApp.app);
  await student.agent.post(`/api/users/current/courses/${course._id}`).expect(204);
  const module = await Module.create({ course: course._id, name: "Week 1" });

  await student.agent.get(`/api/courses/${course._id}/modules`).expect(200);
  for (const actor of [otherFaculty, otherStudent]) {
    await actor.agent.get(`/api/courses/${course._id}/modules`).expect(403);
  }
  for (const actor of [student, otherFaculty, otherStudent]) {
    await actor.agent.post(`/api/courses/${course._id}/modules`).send({ name: "No" }).expect(403);
    await actor.agent.put(`/api/modules/${module._id}`).send({ name: "No" }).expect(403);
    await actor.agent.delete(`/api/modules/${module._id}`).expect(403);
  }
  const response = await faculty.agent.get(`/api/courses/${course._id}/modules`).expect(200);
  assert.equal(response.body[0].name, "Week 1");
});

test("invalid modules and nonexistent resources return 400/404", async () => {
  const { faculty, course } = await courseFixture(testApp.app);
  await faculty.agent.post(`/api/courses/${course._id}/modules`).send({ name: "" }).expect(400);
  await faculty.agent.put("/api/modules/missing").send({}).expect(404);
  await faculty.agent.delete("/api/modules/missing").expect(404);
  await faculty.agent.get("/api/courses/missing/modules").expect(404);
});
