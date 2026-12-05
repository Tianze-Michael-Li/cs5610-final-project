import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import QuizRow from "@/app/(kambaz)/courses/[cid]/quizzes/QuizRow";
import { makeQuiz } from "../helpers/fixtures";

const now = Date.parse("2026-12-03T12:00:00Z");

test("a student's zero score is displayed as a completed attempt", () => {
  const quiz = makeQuiz({ latestAttempt: { score: 0, submittedAt: "2026-12-02T12:00:00Z" } });
  render(<ul><QuizRow quiz={quiz} student={true} now={now} /></ul>);

  expect(screen.getByText("Last score: 0")).toBeInTheDocument();
  expect(screen.queryByText("Not taken")).not.toBeInTheDocument();
});

test("changing a quiz's possible points keeps the student's previous score", () => {
  const quiz = makeQuiz({ points: 10, latestAttempt: { score: 8, submittedAt: "2026-12-02T12:00:00Z" } });
  const view = render(<ul><QuizRow quiz={quiz} student={true} now={now} /></ul>);
  expect(screen.getByText("Last score: 8")).toBeInTheDocument();

  view.rerender(<ul><QuizRow quiz={{ ...quiz, points: 5 }} student={true} now={now} /></ul>);
  expect(screen.getByText(/5 pts/)).toBeInTheDocument();
  expect(screen.getByText("Last score: 8")).toBeInTheDocument();
});

test("a student with no attempt sees Not taken", () => {
  render(<ul><QuizRow quiz={makeQuiz()} student={true} now={now} /></ul>);
  expect(screen.getByText("Not taken")).toBeInTheDocument();
});

test("faculty rows show quiz metadata without a student score", () => {
  const quiz = makeQuiz({ latestAttempt: { score: 8, submittedAt: "2026-12-02T12:00:00Z" } });
  render(<ul><QuizRow quiz={quiz} student={false} now={now} /></ul>);

  expect(screen.getByRole("heading", { name: "HTML Quiz" })).toBeInTheDocument();
  expect(screen.getByText(/10 pts/)).toBeInTheDocument();
  expect(screen.queryByText(/Last score:/)).not.toBeInTheDocument();
  expect(screen.queryByText("Not taken")).not.toBeInTheDocument();
});
