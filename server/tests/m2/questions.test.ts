import { test } from "node:test";
import assert from "node:assert/strict";
import { quizFixture, sampleQuestions, multipleChoiceQuestion, trueFalseQuestion, fillBlankQuestion } from "../helpers/quizzes";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("three question types round-trip with server IDs, stable choices, zero points, and derived totals", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  const input = sampleQuestions();
  const saved = (await faculty.agent.put(path).send({ questions: input, points: 999, questionCount: 999 }).expect(200)).body;
  assert.equal(saved.points, 5);
  assert.equal(saved.questionCount, 3);
  assert.equal(saved.published, false);
  const questions = (await faculty.agent.get(`${path}/questions`).expect(200)).body;
  assert.equal(new Set(questions.map((q: { _id: string }) => q._id)).size, 3);
  for (let index = 0; index < questions.length; index++) {
    assert.equal(typeof questions[index]._id, "string");
    assert.ok(!questions[index]._id.startsWith("draft-"));
    assert.deepEqual(questions[index], { ...input[index], _id: questions[index]._id });
  }
  await faculty.agent.put(path).send({ questions }).expect(200);
  assert.deepEqual((await faculty.agent.get(`${path}/questions`)).body, questions);
});

test("reordering, editing, and removing questions preserves IDs and recalculates totals", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  await faculty.agent.put(path).send({ questions: sampleQuestions() }).expect(200);
  const questions = (await faculty.agent.get(`${path}/questions`)).body;
  const edited = [questions[2], { ...questions[0], points: 4, choices: [
    { _id: "heading", text: "<h1>" }, ...questions[0].choices,
  ] }];
  const saved = (await faculty.agent.put(path).send({ questions: edited }).expect(200)).body;
  assert.equal(saved.points, 7);
  assert.equal(saved.questionCount, 2);
  assert.deepEqual((await faculty.agent.get(`${path}/questions`)).body, edited);
  await faculty.agent.put(path).send({ title: "Keep questions" }).expect(200);
  assert.deepEqual((await faculty.agent.get(`${path}/questions`)).body, edited);
  const empty = (await faculty.agent.put(path).send({ questions: [] }).expect(200)).body;
  assert.equal(empty.points, 0);
  assert.equal(empty.questionCount, 0);
  assert.deepEqual((await faculty.agent.get(`${path}/questions`)).body, []);
});

test("changing question type removes fields from the previous type", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  await faculty.agent.put(path).send({ questions: [multipleChoiceQuestion()] }).expect(200);
  const first = (await faculty.agent.get(`${path}/questions`)).body[0];
  await faculty.agent.put(path).send({ questions: [{ ...first, type: "TRUE_FALSE", correctAnswer: false }] }).expect(200);
  const changed = (await faculty.agent.get(`${path}/questions`)).body[0];
  assert.deepEqual(changed, { _id: first._id, title: first.title, points: first.points,
    question: first.question, type: "TRUE_FALSE", correctAnswer: false });
});

test("invalid question fields reject the complete update without changing settings or saved questions", async () => {
  const { faculty, quiz } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  const before = (await faculty.agent.put(path).send({ questions: sampleQuestions() }).expect(200)).body;
  const original = (await faculty.agent.get(`${path}/questions`)).body;
  const mc = multipleChoiceQuestion();
  const tf = trueFalseQuestion();
  const blank = fillBlankQuestion();
  const invalid = [
    { ...mc, title: "" }, { ...mc, question: "<p>&nbsp;</p>" }, { ...mc, points: -1 },
    { ...mc, points: "2" }, { ...mc, points: null }, { ...mc, type: "ESSAY" },
    { ...mc, choices: null }, { ...mc, choices: [mc.choices[0]] },
    { ...mc, choices: [mc.choices[0], mc.choices[0]] },
    { ...mc, choices: [{ ...mc.choices[0], text: " " }, mc.choices[1]] },
    { ...mc, correctChoiceId: "missing" }, { ...tf, correctAnswer: "true" },
    { ...blank, answers: [] }, { ...blank, answers: ["CSS", " "] }, { ...blank, answers: [3] },
  ];
  for (const question of invalid) {
    await faculty.agent.put(path).send({ title: "Must not save", published: true, questions: [original[0], question] }).expect(400);
    assert.deepEqual((await faculty.agent.get(path)).body, before);
    assert.deepEqual((await faculty.agent.get(`${path}/questions`)).body, original);
  }
  await faculty.agent.put(path).send({ questions: null }).expect(400);
  await faculty.agent.put(path).send({ questions: {} }).expect(400);
  await faculty.agent.put(path).send({ questions: [original[0], original[0]] }).expect(400);
});

test("question IDs cannot be supplied for new questions or borrowed from another quiz", async () => {
  const { faculty, quiz, course } = await quizFixture(testApp.app);
  const path = `/api/quizzes/${quiz._id}`;
  const other = (await faculty.agent.post(`/api/courses/${course._id}/quizzes`).send({ title: "Other" }).expect(201)).body;
  await faculty.agent.put(`/api/quizzes/${other._id}`).send({ questions: [trueFalseQuestion()] }).expect(200);
  const foreign = (await faculty.agent.get(`/api/quizzes/${other._id}/questions`)).body[0];
  for (const question of [foreign, { ...trueFalseQuestion(), _id: "draft-from-client" }]) {
    await faculty.agent.put(path).send({ questions: [question] }).expect(400);
  }
  assert.deepEqual((await faculty.agent.get(`${path}/questions`)).body, []);
  assert.deepEqual((await faculty.agent.get(`/api/quizzes/${other._id}/questions`)).body, [foreign]);
});
