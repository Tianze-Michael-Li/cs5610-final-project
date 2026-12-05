import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import QuizEditor from "@/app/(kambaz)/courses/[cid]/quizzes/QuizEditor";
import QuizDetailsPage from "@/app/(kambaz)/courses/[cid]/quizzes/QuizDetailsPage";
import { createQuizDraft } from "@/app/(kambaz)/courses/[cid]/quizzes/editor";
import * as client from "@/app/(kambaz)/courses/[cid]/quizzes/client";
import type { QuizDetails } from "@/app/(kambaz)/courses/[cid]/quizzes/types";
import type { User } from "@/app/(kambaz)/account/AccountContext";
import { faculty, student, makeQuiz } from "../helpers/fixtures";

const page = vi.hoisted(() => ({
  user: null as User | null, cid: "course-1", qid: "quiz-1", push: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useParams: () => ({ cid: page.cid, qid: page.qid }), useRouter: () => ({ push: page.push }) }));
vi.mock("@/app/(kambaz)/account/AccountContext", () => ({ useAccountContext: () => ({ currentUser: page.user }) }));
vi.mock(import("@/app/(kambaz)/courses/[cid]/quizzes/client"), async (original) => ({
  ...await original(), findQuizById: vi.fn(), findQuestionsForQuiz: vi.fn(), updateQuiz: vi.fn(),
}));

function quiz(overrides: Partial<QuizDetails> = {}): QuizDetails {
  return { ...makeQuiz(), ...createQuizDraft({ title: "HTML Quiz" }),
    _id: "quiz-1", requiresAccessCode: false, published: false, points: 0, questionCount: 0, ...overrides };
}
beforeEach(() => {
  page.user = faculty; page.cid = "course-1"; page.qid = "quiz-1"; page.push.mockReset();
  vi.mocked(client.findQuizById).mockReset().mockResolvedValue(quiz());
  vi.mocked(client.findQuestionsForQuiz).mockReset().mockResolvedValue([]);
  vi.mocked(client.updateQuiz).mockReset().mockImplementation(async (_id, changes) => quiz(changes));
});

test("Save keeps a draft unpublished and navigates to its details only after success", async () => {
  const user = userEvent.setup();
  render(<QuizEditor />);
  const title = await screen.findByLabelText("Title");
  await user.clear(title); await user.type(title, "Week 2");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(client.updateQuiz).toHaveBeenCalledWith("quiz-1", expect.objectContaining({ title: "Week 2", published: false, questions: [] }));
  await waitFor(() => expect(page.push).toHaveBeenCalledWith("/courses/course-1/quizzes/quiz-1"));
});

test("Save and Publish returns to the list while Cancel sends no request", async () => {
  const user = userEvent.setup();
  const view = render(<QuizEditor />);
  await screen.findByLabelText("Title");
  await user.click(screen.getByRole("button", { name: "Save and Publish" }));
  expect(client.updateQuiz).toHaveBeenCalledWith("quiz-1", expect.objectContaining({ published: true }));
  await waitFor(() => expect(page.push).toHaveBeenCalledWith("/courses/course-1/quizzes"));
  view.unmount(); vi.mocked(client.updateQuiz).mockClear(); page.push.mockClear();
  render(<QuizEditor />); await screen.findByLabelText("Title");
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(client.updateQuiz).not.toHaveBeenCalled();
  expect(page.push).toHaveBeenCalledWith("/courses/course-1/quizzes");
});

test("validation prevents a blank title and a failed save preserves all edits for retry", async () => {
  const user = userEvent.setup();
  vi.mocked(client.updateQuiz).mockRejectedValueOnce(new Error("offline")).mockResolvedValue(quiz());
  render(<QuizEditor />);
  const title = await screen.findByLabelText("Title");
  await user.clear(title); await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Enter a quiz title");
  expect(client.updateQuiz).not.toHaveBeenCalled();
  await user.type(title, "Keep my title");
  const description = screen.getByRole("textbox", { name: "Description" });
  description.innerHTML = "<p><b>Keep this formatting</b></p>"; fireEvent.input(description);
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Your changes are still here");
  expect(title).toHaveValue("Keep my title"); expect(description.querySelector("b")).toHaveTextContent("Keep this formatting");
  expect(page.push).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(page.push).toHaveBeenCalled());
});

test("an open question draft blocks global save; updating it includes it in the aggregate save", async () => {
  const user = userEvent.setup();
  render(<QuizEditor />); await screen.findByLabelText("Title");
  await user.click(screen.getByRole("tab", { name: "Questions" }));
  await user.click(screen.getByRole("button", { name: "+ New Question" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Enter the question text.");
  expect(client.updateQuiz).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Edit question 1" }));
  expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  expect(screen.getByRole("tab", { name: "Details" })).toBeDisabled();
  await user.selectOptions(screen.getByLabelText("Question Type"), "TRUE_FALSE");
  const body = screen.getByRole("textbox", { name: "Question" });
  body.innerHTML = "<p>HTML is a markup language.</p>"; fireEvent.input(body);
  await user.click(screen.getByRole("button", { name: "Save Question" }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(client.updateQuiz).toHaveBeenCalledWith("quiz-1", expect.objectContaining({ published: false,
    questions: [expect.objectContaining({ type: "TRUE_FALSE", points: 1, correctAnswer: true })] }));
});

test("student editor access fetches neither editable details nor answers", () => {
  page.user = student; render(<QuizEditor />);
  expect(screen.getByRole("alert")).toHaveTextContent("Only faculty");
  expect(client.findQuizById).not.toHaveBeenCalled(); expect(client.findQuestionsForQuiz).not.toHaveBeenCalled();
});

test("a late save for a different route cannot navigate or replace the new draft", async () => {
  const user = userEvent.setup();
  let finish!: (value: QuizDetails) => void;
  vi.mocked(client.updateQuiz).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const view = render(<QuizEditor />); await screen.findByLabelText("Title");
  await user.click(screen.getByRole("button", { name: "Save" }));
  page.qid = "quiz-2";
  vi.mocked(client.findQuizById).mockResolvedValue(quiz({ _id: "quiz-2", title: "New course quiz" }));
  view.rerender(<QuizEditor />);
  await screen.findByDisplayValue("New course quiz");
  finish(quiz());
  await waitFor(() => expect(screen.getByLabelText("Title")).toHaveValue("New course quiz"));
  expect(page.push).not.toHaveBeenCalled();
});

test("student summary hides faculty controls and passcodes, and does not request answer keys", async () => {
  page.user = student;
  vi.mocked(client.findQuizById).mockResolvedValue(quiz({ published: true, accessCode: "teacher-only-secret", latestAttempt: { score: 0, submittedAt: "2026-12-03T12:00:00Z" } }));
  render(<QuizDetailsPage />);
  expect(await screen.findByRole("heading", { name: "HTML Quiz" })).toBeInTheDocument();
  expect(screen.getByText("Last score: 0")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "View Latest Attempt" })).toHaveAttribute("href", "/courses/course-1/quizzes/quiz-1/take");
  expect(screen.queryByRole("link", { name: "Preview" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
  expect(screen.queryByText("teacher-only-secret")).not.toBeInTheDocument();
  expect(client.findQuestionsForQuiz).not.toHaveBeenCalled();
});

test("quiz details opens the preview for faculty and the first attempt for students", async () => {
  vi.mocked(client.findQuizById).mockResolvedValue(quiz({ published: true }));
  const view = render(<QuizDetailsPage />);
  expect(await screen.findByRole("link", { name: "Preview" })).toHaveAttribute("href", "/courses/course-1/quizzes/quiz-1/preview");
  expect(screen.queryByRole("link", { name: "Take the Quiz" })).not.toBeInTheDocument();
  page.user = student;
  view.rerender(<QuizDetailsPage />);
  expect(await screen.findByRole("link", { name: "Take the Quiz" })).toHaveAttribute("href", "/courses/course-1/quizzes/quiz-1/take");
});

test("editor load failures keep Save unavailable and retry the failed request", async () => {
  const user = userEvent.setup();
  vi.mocked(client.findQuizById).mockRejectedValueOnce(new Error("offline")).mockResolvedValue(quiz());
  render(<QuizEditor />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load the quiz editor");
  expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByLabelText("Title")).toHaveValue("HTML Quiz");
});
