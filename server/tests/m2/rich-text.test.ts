import { test } from "node:test";
import assert from "node:assert/strict";
import { quizFixture, trueFalseQuestion } from "../helpers/quizzes";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("saved rich text retains formatting while removing scripts, active elements, and attributes", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  const html = '<p onclick="alert(1)"><strong>Important</strong> <em>question</em></p><ul><li>One</li></ul>' +
    '<script>alert(1)</script><img src=x onerror="alert(1)"><iframe src="https://example.com"></iframe>';
  const clean = "<p><strong>Important</strong> <em>question</em></p><ul><li>One</li></ul>";
  const saved = (await faculty.agent.put(path).send({
    description: html, questions: [{ ...trueFalseQuestion(), question: html }],
  }).expect(200)).body;
  assert.equal(saved.description, clean);
  assert.equal((await faculty.agent.get(path)).body.description, clean);
  assert.equal((await faculty.agent.get(`${path}/questions`)).body[0].question, clean);
});

test("question text must still contain content after HTML cleanup", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  for (const question of ["<script>alert(1)</script>", "<p><br></p>", "<p>&nbsp;</p>"]) {
    await faculty.agent.put(path).send({ title: "Must not save", questions: [{ ...trueFalseQuestion(), question }] }).expect(400);
    assert.deepEqual((await faculty.agent.get(path)).body, quiz);
  }
  await faculty.agent.put(path).send({ description: "" }).expect(200);
});
