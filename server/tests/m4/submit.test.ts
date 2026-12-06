import { test } from "node:test";
import assert from "node:assert/strict";
import Attempt from "../../Kambaz/Attempts/model";
import { attemptFixture } from "../helpers/attempts";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("submission grades on the server and retries cannot change answers, score or timestamp", async () => {
  const { student, path, answers } = await attemptFixture(testApp.app);
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  const submit = `${path}/${active._id}/submit`;
  const before = Date.now();
  const result = (await student.agent.put(submit).send({ answers, score: 999, points: 999,
    submittedAt: "2000-01-01T00:00:00Z", user: "another-student" }).expect(200)).body;
  assert.equal(result.score, 6);
  assert.equal(result.points, 6);
  assert.ok(Date.parse(result.submittedAt) >= before);
  assert.deepEqual((await student.agent.put(submit).send({ answers: {} }).expect(200)).body, result);
  const saved = await Attempt.findById(active._id).lean();
  assert.deepEqual(saved!.answers, answers);
  assert.equal(saved!.user, student.user._id);
  assert.equal(saved!.status, "SUBMITTED");
  assert.equal(await Attempt.countDocuments(), 1);
});

test("competing submissions settle the attempt once and all return the winning result", async () => {
  const { student, path, answers } = await attemptFixture(testApp.app);
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  const responses = await Promise.all([answers, {}, answers, {}].map((value) =>
    student.agent.put(`${path}/${active._id}/submit`).send({ answers: value }).expect(200)));
  for (const response of responses) assert.deepEqual(response.body, responses[0].body);
  assert.ok([0, 6].includes(responses[0].body.score));
  assert.equal(await Attempt.countDocuments(), 1);
});

test("invalid question IDs, answer types and choices leave the active attempt unchanged", async () => {
  const { student, path, questions } = await attemptFixture(testApp.app);
  const active = (await student.agent.post(path).send({}).expect(201)).body;
  const bad = [undefined, null, [], { foreign: "answer" }, { [questions[0]._id]: "foreign-choice" },
    { [questions[0]._id]: false }, { [questions[1]._id]: "false" }, { [questions[2]._id]: 5 }];
  for (const answers of bad) await student.agent.put(`${path}/${active._id}/submit`).send({ answers }).expect(400);
  await student.agent.put(`${path}/${active._id}/submit`).send([]).expect(400);
  const saved = await Attempt.findById(active._id).lean();
  assert.equal(saved!.status, "IN_PROGRESS");
  assert.equal(saved!.submittedAt, null);
  assert.equal(saved!.score, null);
  assert.equal(saved!.answers, undefined);
});
