import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeAnswers, type Answers, type GradingQuestion } from "../../Kambaz/Attempts/grading";
import { sampleQuestions } from "../helpers/quizzes";

const questions: GradingQuestion[] = sampleQuestions().map((question, index) => ({ ...question, _id: `q${index}` }));
questions[1] = { ...questions[1], correctAnswer: false, points: 1 };

test("all three types grade against their keys, including false and alternate blank spellings", () => {
  for (const blank of [" css ", "CaScAdInG StYlE sHeEtS"]) {
    const result = gradeAnswers(questions, { q0: "link", q1: false, q2: blank }, true);
    assert.equal(result.score, 6);
    assert.equal(result.points, 6);
    assert.ok(result.questions.every((row) => row.correct));
    assert.equal(result.questions[1].answer, false);
    assert.equal(result.questions[1].correctAnswer, false);
  }
});

test("wrong, missing and blank answers score zero without exposing answer keys", () => {
  const cases: Answers[] = [{}, { q0: "paragraph", q1: true, q2: "   " }];
  for (const answers of cases) {
    const result = gradeAnswers(questions, answers);
    assert.equal(result.score, 0);
    assert.ok(result.questions.every((row) => !row.correct && !("correctAnswer" in row)));
    for (const row of result.questions) {
      assert.ok(!("correctChoiceId" in row.question));
      assert.ok(!("answers" in row.question));
    }
  }
  assert.ok(gradeAnswers(questions, {}).questions.every((row) => row.answer === null));
});

test("zero-point questions still report correctness and partial credit is summed by question", () => {
  const result = gradeAnswers([{ ...questions[0], points: 0 }, ...questions.slice(1)], { q0: "link", q1: false });
  assert.equal(result.score, 1);
  assert.equal(result.points, 4);
  assert.deepEqual(result.questions.map((row) => row.correct), [true, true, false]);
});
