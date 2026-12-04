import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import Quizzes from "@/app/(kambaz)/courses/[cid]/quizzes/page";
import * as client from "@/app/(kambaz)/courses/[cid]/quizzes/client";
import type { User } from "@/app/(kambaz)/account/AccountContext";
import type { QuizDetails } from "@/app/(kambaz)/courses/[cid]/quizzes/types";
import { faculty, student, makeQuiz } from "../helpers/fixtures";

const page = vi.hoisted(() => ({ currentUser: null as User | null, cid: "course-1", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useParams: () => ({ cid: page.cid }),
  useRouter: () => ({ push: page.push }),
}));
vi.mock("@/app/(kambaz)/account/AccountContext", () => ({
  useAccountContext: () => ({ currentUser: page.currentUser }),
}));
vi.mock(import("@/app/(kambaz)/courses/[cid]/quizzes/client"), async (importOriginal) => ({
  ...await importOriginal(),
  findQuizzesForCourse: vi.fn(),
  createQuiz: vi.fn(),
  updateQuiz: vi.fn(),
  deleteQuiz: vi.fn(),
}));

const findQuizzes = vi.mocked(client.findQuizzesForCourse);
const createQuiz = vi.mocked(client.createQuiz);
const updateQuiz = vi.mocked(client.updateQuiz);
const deleteQuiz = vi.mocked(client.deleteQuiz);

function details(overrides: Partial<QuizDetails> = {}): QuizDetails {
  return {
    ...makeQuiz(), description: "", quizType: "GRADED_QUIZ", assignmentGroup: "QUIZZES",
    shuffleAnswers: true, timeLimit: 20, multipleAttempts: false, attemptLimit: 1,
    showCorrectAnswers: "NEVER", showCorrectAnswersAt: null, accessCode: "",
    requiresAccessCode: false, oneQuestionAtATime: true, webcamRequired: false,
    lockQuestionsAfterAnswering: false, ...overrides,
  };
}

beforeEach(() => {
  page.currentUser = faculty;
  page.cid = "course-1";
  page.push.mockReset();
  findQuizzes.mockReset().mockResolvedValue([]);
  createQuiz.mockReset().mockResolvedValue(details({ _id: "new-quiz", title: "New Quiz", published: false }));
  updateQuiz.mockReset();
  deleteQuiz.mockReset().mockResolvedValue(undefined);
});

test("faculty can create a draft from the empty list and then edit it", async () => {
  const user = userEvent.setup();
  render(<Quizzes />);
  expect(await screen.findByText("Click + Quiz to add your first quiz.")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "+ Quiz" }));

  expect(createQuiz).toHaveBeenCalledWith("course-1");
  expect(page.push).toHaveBeenCalledWith("/courses/course-1/quizzes/new-quiz/edit");
});

test("failed creation stays on the list and can be retried", async () => {
  const user = userEvent.setup();
  createQuiz.mockRejectedValueOnce(new Error("Unavailable"));
  render(<Quizzes />);
  await user.click(await screen.findByRole("button", { name: "+ Quiz" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to create the quiz");
  expect(page.push).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "+ Quiz" }));
  expect(page.push).toHaveBeenCalledWith("/courses/course-1/quizzes/new-quiz/edit");
});

test("publish waits for the server before changing the row", async () => {
  const user = userEvent.setup();
  let finish!: (quiz: QuizDetails) => void;
  findQuizzes.mockResolvedValue([makeQuiz({ published: false })]);
  updateQuiz.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  render(<Quizzes />);
  await user.click(await screen.findByRole("button", { name: "Publish HTML Quiz" }));

  expect(updateQuiz).toHaveBeenCalledWith("quiz-1", { published: true });
  expect(screen.getByLabelText("Unpublished")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Publish HTML Quiz" })).toBeDisabled();
  await act(async () => finish(details({ published: true })));
  expect(await screen.findByRole("button", { name: "Unpublish HTML Quiz" })).toBeEnabled();
});

test("a failed publish keeps the draft and permits retry", async () => {
  const user = userEvent.setup();
  findQuizzes.mockResolvedValue([makeQuiz({ published: false })]);
  updateQuiz.mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValueOnce(details());
  render(<Quizzes />);
  await user.click(await screen.findByRole("button", { name: "Publish HTML Quiz" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to publish the quiz");
  expect(screen.getByLabelText("Unpublished")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Publish HTML Quiz" }));
  expect(await screen.findByRole("button", { name: "Unpublish HTML Quiz" })).toBeEnabled();
});

test("the context menu includes details, publishing, deletion, and sorting", async () => {
  const user = userEvent.setup();
  findQuizzes.mockResolvedValue([
    makeQuiz({ _id: "html", dueAt: "2026-12-01T12:00:00Z" }),
    makeQuiz({ _id: "css", title: "CSS Quiz", dueAt: "2026-12-03T12:00:00Z" }),
  ]);
  render(<Quizzes />);
  const title = await screen.findByRole("link", { name: "HTML Quiz" });
  expect(title).toHaveAttribute("href", "/courses/course-1/quizzes/html");
  await user.click(screen.getByRole("button", { name: "Options for HTML Quiz" }));
  expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveAttribute("href", "/courses/course-1/quizzes/html");
  expect(screen.getByRole("menuitem", { name: "Delete" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Unpublish" })).toBeInTheDocument();
  await user.click(screen.getByRole("menuitem", { name: "Sort" }));
  await user.click(screen.getByRole("menuitem", { name: "Sort by due date" }));

  expect(within(screen.getByRole("list")).getAllByRole("heading").map((heading) => heading.textContent))
    .toEqual(["HTML Quiz", "CSS Quiz"]);
  expect(screen.getByLabelText("Sort by")).toHaveValue("due");
});

test("deletion can be canceled and a failed deletion leaves the quiz visible", async () => {
  const user = userEvent.setup();
  findQuizzes.mockResolvedValue([makeQuiz()]);
  deleteQuiz.mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValueOnce(undefined);
  render(<Quizzes />);
  await user.click(await screen.findByRole("button", { name: "Options for HTML Quiz" }));
  await user.click(screen.getByRole("menuitem", { name: "Delete" }));
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cancel" }));
  expect(deleteQuiz).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "Options for HTML Quiz" }));
  await user.click(screen.getByRole("menuitem", { name: "Delete" }));
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete Quiz" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to delete the quiz");
  expect(screen.getByRole("link", { name: "HTML Quiz" })).toBeInTheDocument();
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete Quiz" }));
  expect(await screen.findByText("No quizzes for this course.")).toBeInTheDocument();
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
});

test("students have detail links but no authoring controls", async () => {
  page.currentUser = student;
  findQuizzes.mockResolvedValue([makeQuiz()]);
  render(<Quizzes />);
  expect(await screen.findByRole("link", { name: "HTML Quiz" })).toHaveAttribute("href", "/courses/course-1/quizzes/quiz-1");
  expect(screen.queryByRole("button", { name: "+ Quiz" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Options for|Publish|Unpublish/ })).not.toBeInTheDocument();
});

test("a create response from a previous course cannot navigate away from the new course", async () => {
  const user = userEvent.setup();
  let finish!: (quiz: QuizDetails) => void;
  createQuiz.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const view = render(<Quizzes />);
  await user.click(await screen.findByRole("button", { name: "+ Quiz" }));

  page.cid = "course-2";
  findQuizzes.mockResolvedValue([makeQuiz({ _id: "second", course: "course-2", title: "Second Course Quiz" })]);
  view.rerender(<Quizzes />);
  expect(await screen.findByRole("link", { name: "Second Course Quiz" })).toBeInTheDocument();
  await act(async () => finish(details({ _id: "late-create" })));
  await waitFor(() => expect(screen.getByRole("link", { name: "Second Course Quiz" })).toBeInTheDocument());
  expect(page.push).not.toHaveBeenCalled();
});
