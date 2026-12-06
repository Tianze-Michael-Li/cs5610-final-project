import { test } from "node:test";
import assert from "node:assert/strict";
import Attempt from "../../Kambaz/Attempts/model";
import { attemptFixture } from "../helpers/attempts";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("starting reserves one slot and resumes the same shuffled questions and deadline", async () => {
  const { student, path, questions } = await attemptFixture(testApp.app, {
    accessCode: "class", timeLimit: 20, shuffleAnswers: true, oneQuestionAtATime: true, lockQuestionsAfterAnswering: true,
  });
  const before = Date.now();
  const active = (await student.agent.post(path).send({ accessCode: "class" }).expect(201)).body;
  assert.ok(Date.parse(active.expiresAt) >= before + 20 * 60000);
  assert.equal(active.oneQuestionAtATime, true);
  assert.equal(active.lockQuestionsAfterAnswering, true);
  assert.deepEqual(active.questions.map((q: { _id: string }) => q._id), questions.map((q) => q._id));
  assert.deepEqual(active.questions[0].choices.map((c: { _id: string }) => c._id).sort(), ["link", "paragraph"]);
  assert.deepEqual((await student.agent.post(path).send({}).expect(200)).body, active);
  assert.equal(await Attempt.countDocuments(), 1);
  for (const question of active.questions) {
    for (const key of ["correctChoiceId", "correctAnswer", "answers"]) assert.ok(!(key in question));
  }
  assert.ok(!JSON.stringify(active).includes("class"));
});

test("concurrent starts share one slot and cannot bypass a one-attempt limit", async () => {
  const { student, path, answers } = await attemptFixture(testApp.app);
  const responses = await Promise.all(Array.from({ length: 6 }, () => student.agent.post(path).send({})));
  assert.equal(responses.filter((response) => response.status === 201).length, 1);
  assert.ok(responses.every((response) => [200, 201].includes(response.status)));
  const ids = new Set(responses.map((response) => response.body._id));
  assert.equal(ids.size, 1);
  assert.equal(await Attempt.countDocuments(), 1);
  await student.agent.put(`${path}/${responses[0].body._id}/submit`).send({ answers }).expect(200);
  const rejected = await Promise.all(Array.from({ length: 3 }, () => student.agent.post(path).send({})));
  assert.ok(rejected.every((response) => response.status === 409));
  assert.equal(await Attempt.countDocuments(), 1);
});

test("retakes consume only the configured number of slots", async () => {
  const { student, path } = await attemptFixture(testApp.app, { multipleAttempts: true, attemptLimit: 2 });
  for (let i = 0; i < 2; i++) {
    const active = (await student.agent.post(path).send({}).expect(201)).body;
    await student.agent.put(`${path}/${active._id}/submit`).send({ answers: {} }).expect(200);
  }
  await student.agent.post(path).send({}).expect(409);
  assert.equal(await Attempt.countDocuments(), 2);
});
