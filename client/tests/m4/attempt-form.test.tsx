import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import AttemptForm from "@/app/(kambaz)/courses/[cid]/quizzes/AttemptForm";
import AttemptResultView from "@/app/(kambaz)/courses/[cid]/quizzes/AttemptResultView";
import type { AttemptQuestion } from "@/app/(kambaz)/courses/[cid]/quizzes/attemptTypes";

const questions: AttemptQuestion[] = [
  { _id: "choice", title: "Color", type: "MULTIPLE_CHOICE", points: 2, question: "<p>Pick a color.</p>",
    choices: [{ _id: "a", text: "Red" }, { _id: "b", text: "Blue" }] },
  { _id: "bool", title: "Even numbers", type: "TRUE_FALSE", points: 1, question: "Is 3 even?" },
  { _id: "text", title: "Capital", type: "FILL_IN_THE_BLANK", points: 3, question: "Capital of France?" },
];
const props = { questions, oneQuestionAtATime: false, lockQuestionsAfterAnswering: false, expiresAt: null };

test("one-question navigation keeps all three answers including false, and retry sends the same submission", async () => {
  const user = userEvent.setup();
  const submit = vi.fn().mockRejectedValueOnce(new Error("Try again.")).mockResolvedValue(undefined);
  render(<AttemptForm {...props} oneQuestionAtATime onSubmit={submit} />);
  await user.click(screen.getByRole("radio", { name: "Blue" }));
  await user.click(screen.getByRole("button", { name: "Next" }));
  await user.click(screen.getByRole("radio", { name: "False" }));
  await user.click(screen.getByRole("button", { name: "Previous" }));
  expect(screen.getByRole("radio", { name: "Blue" })).toBeChecked();
  await user.click(screen.getByRole("button", { name: "Next" }));
  await user.click(screen.getByRole("button", { name: "Next" }));
  await user.type(screen.getByLabelText("Your answer"), "Paris");
  await user.click(screen.getByRole("button", { name: "Submit Quiz" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Try again.");
  expect(screen.getByLabelText("Your answer")).toHaveValue("Paris");
  await user.click(screen.getByRole("button", { name: "Retry submission" }));
  expect(submit.mock.calls).toEqual([[{ choice: "b", bool: false, text: "Paris" }], [{ choice: "b", bool: false, text: "Paris" }]]);
});

test("earlier locked questions cannot be reopened; a missing response stays unanswered", async () => {
  const user = userEvent.setup();
  const submit = vi.fn().mockResolvedValue(undefined);
  render(<AttemptForm {...props} oneQuestionAtATime lockQuestionsAfterAnswering onSubmit={submit} />);
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.queryByRole("button", { name: "Previous" })).toBeNull();
  await user.click(screen.getByRole("radio", { name: "False" }));
  await user.click(screen.getByRole("button", { name: "Next" }));
  await user.type(screen.getByLabelText("Your answer"), "Lyon");
  await user.clear(screen.getByLabelText("Your answer"));
  await user.click(screen.getByRole("button", { name: "Submit Quiz" }));
  expect(submit).toHaveBeenCalledWith({ bool: false });
});

test("with answer locking, each next answer and submission takes one click", async () => {
  const user = userEvent.setup();
  const submit = vi.fn().mockResolvedValue(undefined);
  render(<AttemptForm {...props} lockQuestionsAfterAnswering onSubmit={submit} />);
  await user.click(screen.getByRole("radio", { name: "Blue" }));
  await user.click(screen.getByRole("radio", { name: "False" }));
  expect(screen.getByRole("radio", { name: "Blue" })).toBeDisabled();
  expect(screen.getByRole("radio", { name: "False" })).toBeChecked();
  await user.type(screen.getByLabelText("Your answer"), "Paris");
  expect(screen.getByRole("radio", { name: "False" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Submit Quiz" }));
  expect(submit).toHaveBeenCalledTimes(1);
  expect(submit).toHaveBeenCalledWith({ choice: "b", bool: false, text: "Paris" });
});

test("clicking the current prompt keeps its answer editable and clicking another prompt locks it", async () => {
  const user = userEvent.setup();
  render(<AttemptForm {...props} lockQuestionsAfterAnswering onSubmit={vi.fn()} />);
  const blue = screen.getByRole("radio", { name: "Blue" });
  const red = screen.getByRole("radio", { name: "Red" });
  await user.click(blue);
  await user.click(screen.getByText("Pick a color."));
  await user.click(red);
  expect(red).toBeChecked();

  await user.click(screen.getByText("Is 3 even?"));
  expect(red).toBeDisabled();
  await user.click(blue);
  expect(red).toBeChecked();
  expect(screen.getByRole("radio", { name: "False" })).toBeEnabled();
});

test("tabbing out of an answered blank locks it and leaves unanswered questions editable", async () => {
  const user = userEvent.setup();
  render(<AttemptForm {...props} lockQuestionsAfterAnswering onSubmit={vi.fn()} />);
  const blank = screen.getByLabelText("Your answer");
  await user.type(blank, "Paris");
  await user.tab();
  expect(screen.getByRole("button", { name: "Submit Quiz" })).toHaveFocus();
  expect(blank).toBeDisabled();
  expect(blank).toHaveValue("Paris");
  expect(screen.getByRole("radio", { name: "True" })).toBeEnabled();
});

test("expiry submits current answers once and preserves them for manual retry after a connection error", async () => {
  vi.useFakeTimers();
  try {
    const expiresAt = new Date(Date.now() + 3000).toISOString();
    const submit = vi.fn().mockRejectedValueOnce(new Error("Connection lost")).mockResolvedValue(undefined);
    render(<AttemptForm {...props} expiresAt={expiresAt} onSubmit={submit} />);
    fireEvent.click(screen.getByRole("radio", { name: "False" }));
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(screen.getByText("Time is up.")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "False" })).toBeDisabled();
    await act(() => vi.advanceTimersByTimeAsync(4000));
    fireEvent.focus(window);
    expect(submit).toHaveBeenCalledTimes(1);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Retry submission" })); });
    expect(submit.mock.calls).toEqual([[{ bool: false }], [{ bool: false }]]);
  } finally { vi.useRealTimers(); }
});

test("results show answer labels, unanswered items and only the correct answers released by the server", () => {
  render(<AttemptResultView result={{ score: 0, points: 6, submittedAt: "2026-12-04T15:00:00Z", questions: [
    { question: questions[0], answer: "b", correct: false, correctAnswer: "a" },
    { question: questions[1], answer: false, correct: false },
    { question: questions[2], answer: null, correct: false },
  ] }} />);
  expect(screen.getByRole("heading", { name: "Score: 0 / 6" })).toBeInTheDocument();
  expect(screen.getByText("Your answer: Blue")).toBeInTheDocument();
  expect(screen.getByText("Your answer: False")).toBeInTheDocument();
  expect(screen.getByText("Your answer: No answer")).toBeInTheDocument();
  expect(screen.getAllByText(/Correct answer:/)).toHaveLength(1);
  expect(screen.getByText("Correct answer: Red")).toBeInTheDocument();
  expect(screen.queryByRole("radio")).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
});
