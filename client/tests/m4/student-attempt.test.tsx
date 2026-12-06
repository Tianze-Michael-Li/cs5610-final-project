import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { User } from "@/app/(kambaz)/account/AccountContext";
import StudentAttemptPage from "@/app/(kambaz)/courses/[cid]/quizzes/[qid]/take/page";
import { findQuizById } from "@/app/(kambaz)/courses/[cid]/quizzes/client";
import { createQuizDraft } from "@/app/(kambaz)/courses/[cid]/quizzes/editor";
import { readAttemptStatus, startAttempt, submitAttempt } from "@/app/(kambaz)/courses/[cid]/quizzes/attemptClient";
import type { ActiveAttempt, AttemptStatus } from "@/app/(kambaz)/courses/[cid]/quizzes/attemptClient";
import type { AttemptResult } from "@/app/(kambaz)/courses/[cid]/quizzes/attemptTypes";
import { faculty, makeQuiz, student } from "../helpers/fixtures";

const page = vi.hoisted(() => ({ account: null as User | null, course: "course-1" }));
vi.mock("next/navigation", () => ({ useParams: () => ({ cid: page.course, qid: "quiz-1" }) }));
vi.mock("@/app/(kambaz)/account/AccountContext", () => ({
  useAccountContext: () => ({ currentUser: page.account }),
}));
vi.mock(import("@/app/(kambaz)/courses/[cid]/quizzes/client"), async (original) => ({
  ...await original(), findQuizById: vi.fn(),
}));
vi.mock(import("@/app/(kambaz)/courses/[cid]/quizzes/attemptClient"), async (original) => ({
  ...await original(), readAttemptStatus: vi.fn(), startAttempt: vi.fn(), submitAttempt: vi.fn(),
}));

const active: ActiveAttempt = {
  _id: "attempt-1", expiresAt: null, oneQuestionAtATime: false, lockQuestionsAfterAnswering: false,
  questions: [{ _id: "q1", type: "TRUE_FALSE", title: "HTML", question: "HTML uses tags.", points: 2 }],
};
const result: AttemptResult = {
  score: 0, points: 2, submittedAt: "2026-12-05T10:00:00Z",
  questions: [{ question: active.questions[0], answer: false, correct: false }],
};
const ready: AttemptStatus = {
  attemptsUsed: 0, attemptLimit: 1, canStart: true, reason: null,
  requiresAccessCode: false, latest: null, active: null,
};
const exhausted = { ...ready, canStart: false, attemptsUsed: 1, latest: result };
const details = { ...createQuizDraft(), ...makeQuiz(), requiresAccessCode: false };

beforeEach(() => {
  vi.resetAllMocks();
  page.course = "course-1";
  page.account = student;
  vi.mocked(findQuizById).mockResolvedValue(details);
  vi.mocked(readAttemptStatus).mockResolvedValue(ready);
});

test("requires a student and verifies the quiz's course before loading personal attempts", async () => {
  page.account = null;
  const view = render(<StudentAttemptPage />);
  expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/account/signin");
  page.account = faculty;
  view.rerender(<StudentAttemptPage />);
  expect(screen.getByRole("alert")).toHaveTextContent("Only students");
  expect(findQuizById).not.toHaveBeenCalled();
  page.account = student;
  page.course = "another-course";
  view.rerender(<StudentAttemptPage />);
  expect(await screen.findByText("This quiz is unavailable in this course.")).toBeInTheDocument();
  expect(readAttemptStatus).not.toHaveBeenCalled();
});

test("allows a failed status load to retry and displays the server's availability decision", async () => {
  const user = userEvent.setup();
  vi.mocked(readAttemptStatus).mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce({ ...ready, canStart: false, reason: "This quiz opens tomorrow." });
  render(<StudentAttemptPage />);
  await user.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText("This quiz opens tomorrow.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Start quiz" })).not.toBeInTheDocument();
  expect(startAttempt).not.toHaveBeenCalled();
});

test("retries an access code and failed submission, then shows the saved zero score and attempt limit", async () => {
  const user = userEvent.setup();
  vi.mocked(readAttemptStatus).mockResolvedValueOnce({ ...ready, requiresAccessCode: true }).mockResolvedValue(exhausted);
  vi.mocked(startAttempt).mockRejectedValueOnce({
    isAxiosError: true, response: { status: 403, data: { message: "Incorrect access code." } },
  }).mockResolvedValueOnce(active);
  vi.mocked(submitAttempt).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(result);
  render(<StudentAttemptPage />);
  const code = await screen.findByLabelText("Access code");
  await user.type(code, "wrong");
  await user.click(screen.getByRole("button", { name: "Start quiz" }));
  expect(await screen.findByText("Incorrect access code.")).toBeInTheDocument();
  await user.clear(code);
  await user.type(code, "class");
  await user.click(screen.getByRole("button", { name: "Start quiz" }));
  expect(startAttempt).toHaveBeenLastCalledWith("quiz-1", "class");
  const choice = await screen.findByRole("radio", { name: "False" });
  await user.click(choice);
  await user.click(screen.getByRole("button", { name: "Submit Quiz" }));
  const retry = await screen.findByRole("button", { name: "Retry submission" });
  expect(choice).toBeChecked();
  await user.click(retry);
  expect(submitAttempt).toHaveBeenCalledTimes(2);
  expect(submitAttempt).toHaveBeenLastCalledWith("quiz-1", "attempt-1", { q1: false });
  expect(await screen.findByRole("heading", { name: "Score: 0 / 2" })).toBeInTheDocument();
  expect(await screen.findByText("Attempts used: 1 of 1")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Retake quiz" })).not.toBeInTheDocument();
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
});

test("keeps the formatted quiz instructions visible while answering", async () => {
  const user = userEvent.setup();
  vi.mocked(findQuizById).mockResolvedValueOnce({ ...details, description: "<p><strong>Round to two decimals.</strong></p>" });
  vi.mocked(startAttempt).mockResolvedValueOnce(active);
  render(<StudentAttemptPage />);
  await user.click(await screen.findByRole("button", { name: "Start quiz" }));
  expect(await screen.findByRole("form", { name: "Quiz answers" })).toBeVisible();
  expect(screen.getByText("Round to two decimals.", { selector: "strong" })).toBeVisible();
});

test("an expired submission reloads the saved result instead of offering endless retries", async () => {
  const user = userEvent.setup();
  vi.mocked(readAttemptStatus).mockResolvedValueOnce({ ...ready, active }).mockResolvedValue(exhausted);
  vi.mocked(submitAttempt).mockRejectedValueOnce({
    isAxiosError: true, response: { status: 410, data: { message: "This attempt expired." } },
  });
  render(<StudentAttemptPage />);
  await user.click(await screen.findByRole("radio", { name: "False" }));
  await user.click(screen.getByRole("button", { name: "Submit Quiz" }));
  expect(await screen.findByRole("heading", { name: "Score: 0 / 2" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Retry submission" })).not.toBeInTheDocument();
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
});

test("uses an existing active attempt even when the last slot has already been reserved", async () => {
  vi.mocked(readAttemptStatus).mockResolvedValueOnce({ ...exhausted, active });
  render(<StudentAttemptPage />);
  expect(await screen.findByRole("radio", { name: "True" })).toBeInTheDocument();
  expect(startAttempt).not.toHaveBeenCalled();
});

test("a permitted retake replaces the first result and uses the final slot", async () => {
  const user = userEvent.setup();
  const second = { ...result, score: 2, questions: [{ question: active.questions[0], answer: true, correct: true }] };
  vi.mocked(readAttemptStatus)
    .mockResolvedValueOnce({ ...ready, attemptsUsed: 1, attemptLimit: 2, latest: result })
    .mockResolvedValue({ ...exhausted, attemptsUsed: 2, attemptLimit: 2, latest: second });
  vi.mocked(startAttempt).mockResolvedValueOnce({ ...active, _id: "attempt-2" });
  vi.mocked(submitAttempt).mockResolvedValueOnce(second);
  render(<StudentAttemptPage />);
  await user.click(await screen.findByRole("button", { name: "Retake quiz" }));
  await user.click(await screen.findByRole("radio", { name: "True" }));
  await user.click(screen.getByRole("button", { name: "Submit Quiz" }));
  expect(await screen.findByText("Attempts used: 2 of 2")).toBeInTheDocument();
  expect(submitAttempt).toHaveBeenCalledWith("quiz-1", "attempt-2", { q1: true });
  expect(screen.getByRole("heading", { name: "Score: 2 / 2" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Score: 0 / 2" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Retake quiz" })).not.toBeInTheDocument();
});

test("an older score-only attempt keeps its date and zero score without inventing answers", async () => {
  vi.mocked(findQuizById).mockResolvedValueOnce({ ...details, latestAttempt: { score: 0, submittedAt: result.submittedAt } });
  vi.mocked(readAttemptStatus).mockResolvedValueOnce({ ...ready, attemptsUsed: 1, attemptLimit: 2 });
  render(<StudentAttemptPage />);
  expect(await screen.findByRole("heading", { name: "Last score: 0" })).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Previous score" }).querySelector("time")).toHaveAttribute("datetime", result.submittedAt);
  expect(screen.getByText("Individual answers are unavailable for this attempt.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Retake quiz" })).toBeEnabled();
});

test("another account never sees the previous user's result while its own status is loading", async () => {
  vi.mocked(readAttemptStatus).mockResolvedValueOnce({ ...exhausted, attemptLimit: 2, canStart: true })
    .mockImplementationOnce(() => new Promise(() => {}));
  const view = render(<StudentAttemptPage />);
  expect(await screen.findByRole("heading", { name: "Score: 0 / 2" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Retake quiz" })).toBeInTheDocument();
  page.account = { ...student, _id: "student-2" };
  view.rerender(<StudentAttemptPage />);
  expect(screen.queryByRole("heading", { name: "Score: 0 / 2" })).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Loading");
});
