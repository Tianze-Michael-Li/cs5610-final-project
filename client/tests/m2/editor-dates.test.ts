import { expect, test } from "vitest";
import { createQuizDraft, fromLocalDateTime, toLocalDateTime, validateQuizDraft } from "@/app/(kambaz)/courses/[cid]/quizzes/editor";

test("defaults match the assignment while an explicitly disabled time limit stays disabled", () => {
  const draft = createQuizDraft();
  expect(draft).toMatchObject({ quizType: "GRADED_QUIZ", assignmentGroup: "QUIZZES", shuffleAnswers: true,
    timeLimit: 20, multipleAttempts: false, attemptLimit: 1, accessCode: "", oneQuestionAtATime: true,
    webcamRequired: false, lockQuestionsAfterAnswering: false });
  expect(createQuizDraft({ timeLimit: null }).timeLimit).toBeNull();
});

test("editing an offset timestamp uses local time without shifting its instant", () => {
  const original = "2026-12-06T23:59:00-05:00";
  expect(Date.parse(fromLocalDateTime(toLocalDateTime(original))!)).toBe(Date.parse(original));
  expect(fromLocalDateTime("")).toBeNull(); expect(toLocalDateTime(null)).toBe("");
});

test("dates and conditional fields reject invalid saves without enforcing an arbitrary due-date window", () => {
  const draft = createQuizDraft();
  expect(validateQuizDraft({ ...draft, availableAt: "2026-12-07T00:00:00Z", availableUntil: "2026-12-06T00:00:00Z" })).toMatch(/Until/);
  expect(validateQuizDraft({ ...draft, showCorrectAnswers: "AT_DATE" })).toMatch(/when/);
  expect(validateQuizDraft({ ...draft, showCorrectAnswers: "AFTER_DUE_DATE" })).toMatch(/due date/);
  expect(validateQuizDraft({ ...draft, timeLimit: NaN })).toMatch(/Time limit/);
  expect(validateQuizDraft({ ...draft, multipleAttempts: true, attemptLimit: 1.5 })).toMatch(/attempts/);
  expect(validateQuizDraft({ ...draft, dueAt: "2026-12-01T00:00:00Z", availableAt: "2026-12-02T00:00:00Z" })).toBe("");
});
