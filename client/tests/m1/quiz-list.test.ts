import { expect, test } from "vitest";
import { quizAvailability, sortQuizzes } from "@/app/(kambaz)/courses/[cid]/quizzes/list";
import type { QuizSort } from "@/app/(kambaz)/courses/[cid]/quizzes/types";
import { makeQuiz } from "../helpers/fixtures";

const opening = "2026-12-01T12:00:00Z";
const closing = "2026-12-06T12:00:00Z";

test("a quiz becomes available at its opening time", () => {
  const quiz = makeQuiz({ availableAt: opening, availableUntil: closing });
  expect(quizAvailability(quiz, Date.parse(opening))).toBe("Available");
});

test("a quiz closes at the end of its availability window", () => {
  const quiz = makeQuiz({ availableAt: opening, availableUntil: closing });
  expect(quizAvailability(quiz, Date.parse(closing))).toBe("Closed");
});

test("a future quiz displays a not-available-until message", () => {
  const quiz = makeQuiz({ availableAt: opening });
  expect(quizAvailability(quiz, Date.parse(opening) - 1)).toMatch(/^Not available until /);
});

test("a draft stays unpublished even during its availability window", () => {
  const quiz = makeQuiz({ published: false, availableAt: opening, availableUntil: closing });
  expect(quizAvailability(quiz, Date.parse(opening))).toBe("Unpublished");
});

test.each<{ sort: QuizSort; expected: string[] }>([
  { sort: "name", expected: ["Alpha", "Beta", "Gamma"] },
  { sort: "due", expected: ["Beta", "Gamma", "Alpha"] },
  { sort: "available", expected: ["Gamma", "Alpha", "Beta"] },
])("sorts by $sort without changing the original list", ({ sort, expected }) => {
  const quizzes = [
    makeQuiz({ _id: "c", title: "Gamma", dueAt: "2026-12-02T12:00:00Z", availableAt: "2026-11-30T12:00:00Z" }),
    makeQuiz({ _id: "a", title: "Alpha", dueAt: "2026-12-03T12:00:00Z", availableAt: "2026-12-01T12:00:00Z" }),
    makeQuiz({ _id: "b", title: "Beta", dueAt: "2026-12-01T12:00:00Z", availableAt: "2026-12-02T12:00:00Z" }),
  ];

  const sorted = sortQuizzes(quizzes, sort);

  expect(sorted.map((quiz) => quiz.title)).toEqual(expected);
  expect(quizzes.map((quiz) => quiz.title)).toEqual(["Gamma", "Alpha", "Beta"]);
});
