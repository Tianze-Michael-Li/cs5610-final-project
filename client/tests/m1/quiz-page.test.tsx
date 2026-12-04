import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import Quizzes from "@/app/(kambaz)/courses/[cid]/quizzes/page";
import * as client from "@/app/(kambaz)/courses/[cid]/quizzes/client";
import type { User } from "@/app/(kambaz)/account/AccountContext";
import type { QuizListItem } from "@/app/(kambaz)/courses/[cid]/quizzes/types";
import { faculty, student, makeQuiz } from "../helpers/fixtures";

const page = vi.hoisted(() => ({ currentUser: null as User | null }));

// Supply the route, signed-in user, and API responses; render the real page.
vi.mock("next/navigation", () => ({
  useParams: () => ({ cid: "course-1" }),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(kambaz)/account/AccountContext", () => ({
  useAccountContext: () => ({ currentUser: page.currentUser }),
}));
vi.mock(import("@/app/(kambaz)/courses/[cid]/quizzes/client"), async (importOriginal) => ({
  ...await importOriginal(),
  findQuizzesForCourse: vi.fn(),
}));

const findQuizzes = vi.mocked(client.findQuizzesForCourse);
beforeEach(() => {
  page.currentUser = faculty;
  findQuizzes.mockReset().mockResolvedValue([]);
});

test("shows a loading message while the quiz request is pending", () => {
  findQuizzes.mockReturnValue(new Promise<QuizListItem[]>(() => {}));
  render(<Quizzes />);

  expect(screen.getByRole("status")).toHaveTextContent("Loading quizzes");
  expect(findQuizzes).toHaveBeenCalledWith("course-1", expect.any(AbortSignal));
});

test("faculty see drafts for the current course but not another course's quizzes", async () => {
  findQuizzes.mockResolvedValue([
    makeQuiz(),
    makeQuiz({ _id: "draft", title: "React Draft", published: false }),
    makeQuiz({ _id: "other", course: "course-2", title: "Other Course Quiz" }),
  ]);
  render(<Quizzes />);

  expect(await screen.findByRole("heading", { name: "React Draft" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "HTML Quiz" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Other Course Quiz" })).not.toBeInTheDocument();
});

test("students see published quizzes and their latest score, including zero", async () => {
  page.currentUser = student;
  findQuizzes.mockResolvedValue([
    makeQuiz({ latestAttempt: { score: 0, submittedAt: "2026-12-02T12:00:00Z" } }),
    makeQuiz({ _id: "draft", title: "React Draft", published: false }),
  ]);
  render(<Quizzes />);

  expect(await screen.findByText("Last score: 0 / 10")).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "React Draft" })).not.toBeInTheDocument();
});

test("search and sort controls update the visible quiz list", async () => {
  const user = userEvent.setup();
  findQuizzes.mockResolvedValue([
    makeQuiz({ _id: "html", title: "HTML Quiz", dueAt: "2026-12-01T12:00:00Z" }),
    makeQuiz({ _id: "css", title: "CSS Quiz", dueAt: "2026-12-03T12:00:00Z" }),
  ]);
  render(<Quizzes />);
  const list = await screen.findByRole("list");

  expect(within(list).getAllByRole("heading").map((heading) => heading.textContent))
    .toEqual(["CSS Quiz", "HTML Quiz"]);
  await user.selectOptions(screen.getByLabelText("Sort by"), "due");
  expect(within(list).getAllByRole("heading").map((heading) => heading.textContent))
    .toEqual(["HTML Quiz", "CSS Quiz"]);

  await user.type(screen.getByRole("searchbox", { name: "Search quizzes" }), "  hTmL  ");
  expect(screen.getByRole("heading", { name: "HTML Quiz" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "CSS Quiz" })).not.toBeInTheDocument();
});

test.each([
  { account: faculty, message: "No quizzes for this course." },
  { account: student, message: "No published quizzes for this course." },
])("shows the correct empty state for $account.role", async ({ account, message }) => {
  page.currentUser = account;
  render(<Quizzes />);
  expect(await screen.findByText(message)).toBeInTheDocument();
});

test("a failed request can be retried successfully", async () => {
  const user = userEvent.setup();
  findQuizzes.mockRejectedValueOnce(new Error("Network error")).mockResolvedValueOnce([makeQuiz()]);
  render(<Quizzes />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load quizzes.");

  await user.click(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByRole("heading", { name: "HTML Quiz" })).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(findQuizzes).toHaveBeenCalledTimes(2);
});

test("signed-out users get a sign-in link without loading quizzes", () => {
  page.currentUser = null;
  render(<Quizzes />);

  expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/account/signin");
  expect(findQuizzes).not.toHaveBeenCalled();
});
