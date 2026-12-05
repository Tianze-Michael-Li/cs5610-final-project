import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { User } from "@/app/(kambaz)/account/AccountContext";
import FacultyPreview from "@/app/(kambaz)/courses/[cid]/quizzes/FacultyPreview";
import * as quizClient from "@/app/(kambaz)/courses/[cid]/quizzes/client";
import * as attemptClient from "@/app/(kambaz)/courses/[cid]/quizzes/attemptClient";
import { createQuizDraft } from "@/app/(kambaz)/courses/[cid]/quizzes/editor";
import { gradePreview, preparePreview } from "@/app/(kambaz)/courses/[cid]/quizzes/preview";
import type { QuizDetails, QuizQuestion } from "@/app/(kambaz)/courses/[cid]/quizzes/types";
import { faculty, student, makeQuiz } from "../helpers/fixtures";

const session = vi.hoisted(() => ({ user: null as User | null }));
vi.mock("next/navigation", () => ({ useParams: () => ({ cid: "course-1", qid: "quiz-1" }) }));
vi.mock("@/app/(kambaz)/account/AccountContext", () => ({
  useAccountContext: () => ({ currentUser: session.user }),
}));
vi.mock(import("@/app/(kambaz)/courses/[cid]/quizzes/client"), async (original) => ({
  ...await original(), findQuizById: vi.fn(), findQuestionsForQuiz: vi.fn(), updateQuiz: vi.fn(),
}));
vi.mock("@/app/(kambaz)/courses/[cid]/quizzes/attemptClient", () => ({
  startAttempt: vi.fn(), submitAttempt: vi.fn(),
}));

const quiz: QuizDetails = {
  ...createQuizDraft(), ...makeQuiz(), shuffleAnswers: false, oneQuestionAtATime: false,
  showCorrectAnswers: "NEVER", requiresAccessCode: false, timeLimit: null,
};
const questions: QuizQuestion[] = [
  { _id: "color", type: "MULTIPLE_CHOICE", title: "Colors", question: "Pick a primary color.", points: 3,
    choices: [{ _id: "r", text: "Red" }, { _id: "g", text: "Green" }], correctChoiceId: "r" },
  { _id: "number", type: "TRUE_FALSE", title: "Numbers", question: "Is ten odd?", points: 1, correctAnswer: false },
  { _id: "city", type: "FILL_IN_THE_BLANK", title: "Cities", question: "Name the city.", points: 2,
    answers: ["New York", "NYC"] },
];

beforeEach(() => {
  vi.clearAllMocks();
  session.user = faculty;
  vi.mocked(quizClient.findQuizById).mockResolvedValue(quiz);
  vi.mocked(quizClient.findQuestionsForQuiz).mockResolvedValue(questions);
});

test("faculty can preview, answer and grade all three question types without saving an attempt", async () => {
  const user = userEvent.setup();
  render(<FacultyPreview />);
  expect(await screen.findByRole("heading", { name: "HTML Quiz — Preview" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Edit Quiz" })).toHaveAttribute("href", "/courses/course-1/quizzes/quiz-1/edit?tab=questions");
  await user.click(screen.getByRole("radio", { name: "Green" }));
  await user.click(screen.getByRole("radio", { name: "False" }));
  await user.type(screen.getByLabelText("Your answer"), "  nyc  ");
  await user.click(screen.getByRole("button", { name: "Submit Quiz" }));
  const results = await screen.findByRole("region", { name: "Quiz results" });
  expect(within(results).getByRole("heading", { name: "Score: 3 / 6" })).toBeVisible();
  expect(within(results).getByText(/Incorrect/)).toBeVisible();
  expect(within(results).getAllByText(/✓ Correct/)).toHaveLength(2);
  expect(within(results).queryByText(/Correct answer:/)).toBeNull();
  expect(quizClient.findQuestionsForQuiz).toHaveBeenCalledTimes(1);
  expect(quizClient.updateQuiz).not.toHaveBeenCalled();
  expect(attemptClient.startAttempt).not.toHaveBeenCalled();
  expect(attemptClient.submitAttempt).not.toHaveBeenCalled();
});

test("grades choice ids, keeps the grading key out of the form, and can return zero", () => {
  const items = preparePreview(questions, false);
  expect(items.map((item) => item.question)).toEqual([
    { _id: "color", type: "MULTIPLE_CHOICE", title: "Colors", question: "Pick a primary color.", points: 3,
      choices: [{ _id: "r", text: "Red" }, { _id: "g", text: "Green" }] },
    { _id: "number", type: "TRUE_FALSE", title: "Numbers", question: "Is ten odd?", points: 1 },
    { _id: "city", type: "FILL_IN_THE_BLANK", title: "Cities", question: "Name the city.", points: 2 },
  ]);
  const unanswered = gradePreview(items, {}, quiz);
  expect(unanswered.score).toBe(0);
  expect(unanswered.questions.every((item) => item.answer === null && !item.correct)).toBe(true);
  const result = gradePreview(items, { color: "r" }, { ...quiz, showCorrectAnswers: "AFTER_SUBMISSION" });
  expect(result.score).toBe(3);
  expect(result.questions.map((item) => item.correctAnswer)).toEqual(["r", false, "New York"]);
});

test("opening another course's URL never fetches its answer keys", async () => {
  vi.mocked(quizClient.findQuizById).mockResolvedValue({ ...quiz, course: "course-2" });
  render(<FacultyPreview />);
  expect(await screen.findByRole("alert")).toHaveTextContent("could not be found in this course");
  expect(quizClient.findQuestionsForQuiz).not.toHaveBeenCalled();
  expect(screen.queryByRole("form")).toBeNull();
});

test("switching to a student account discards pending faculty reads", async () => {
  let finish!: (questions: QuizQuestion[]) => void;
  vi.mocked(quizClient.findQuestionsForQuiz).mockImplementationOnce(() =>
    new Promise((resolve) => { finish = resolve; }));
  const { rerender } = render(<FacultyPreview />);
  await vi.waitFor(() => expect(quizClient.findQuestionsForQuiz).toHaveBeenCalledOnce());
  session.user = student;
  rerender(<FacultyPreview />);
  await act(async () => finish(questions));
  expect(screen.getByRole("alert")).toHaveTextContent("Only faculty");
  expect(screen.queryByRole("form")).toBeNull();
  expect(quizClient.findQuizById).toHaveBeenCalledTimes(1);
});
