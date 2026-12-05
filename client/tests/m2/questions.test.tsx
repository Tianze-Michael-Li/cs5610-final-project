import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import QuestionsPanel from "@/app/(kambaz)/courses/[cid]/quizzes/QuestionsPanel";
import type { QuizQuestion } from "@/app/(kambaz)/courses/[cid]/quizzes/types";

// Rich-text formatting is checked separately; these cases exercise question editing.
vi.mock("@/app/(kambaz)/courses/[cid]/quizzes/RichTextEditor", () => ({
  RichTextEditor: ({ id, label, value, onChange, disabled }: {
    id: string; label: string; value: string; onChange: (value: string) => void; disabled?: boolean;
  }) => <label htmlFor={id}>{label}<textarea id={id} value={value} disabled={disabled}
    onChange={(event) => onChange(event.target.value)} /></label>,
  RichText: ({ html }: { html: string }) => <div>{html.replace(/<[^>]*>/g, "")}</div>,
}));

const original: QuizQuestion = {
  _id: "question-1", title: "Original question", points: 4, question: "<p>Choose the right value.</p>",
  type: "MULTIPLE_CHOICE", choices: [{ _id: "one", text: "One" }, { _id: "two", text: "Two" }],
  correctChoiceId: "two",
};

function Harness({ initial = [], changed, editing }: {
  initial?: QuizQuestion[];
  changed?: (questions: QuizQuestion[]) => void;
  editing?: (value: boolean) => void;
}) {
  const [questions, setQuestions] = useState(initial);
  return <QuestionsPanel questions={questions} onChange={(next) => { setQuestions(next); changed?.(next); }}
    onEditingChange={editing} />;
}

test("a new question starts as a multiple-choice preview and cancel discards the unfinished question", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  const editing = vi.fn();
  render(<Harness changed={changed} editing={editing} />);

  expect(screen.getByText(/No questions yet/)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "+ New Question" }));
  expect(screen.getByRole("heading", { name: "1. New Question" })).toBeInTheDocument();
  expect(screen.getByText("Multiple Choice")).toBeInTheDocument();
  expect(screen.queryByLabelText("Question Type")).not.toBeInTheDocument();
  expect(editing).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Edit question 1" }));
  expect(screen.getByLabelText("Question Type")).toHaveValue("MULTIPLE_CHOICE");
  expect(screen.getByRole("button", { name: "+ New Question" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Cancel Question" }));

  expect(changed).toHaveBeenLastCalledWith([]);
  expect(editing.mock.calls.map(([value]) => value)).toEqual([true, false]);
  expect(screen.getByText(/No questions yet/)).toBeInTheDocument();
});

test("adding/removing choices keeps the selected answer attached to the correct choice", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  render(<Harness initial={[original]} changed={changed} />);
  await user.click(screen.getByRole("button", { name: "+ New Question" }));
  expect(screen.getAllByRole("article").map((card) => card.querySelector("h3")?.textContent))
    .toEqual(["1. Original question", "2. New Question"]);
  await user.click(screen.getByRole("button", { name: "Edit question 2" }));
  await user.clear(screen.getByLabelText("Question Title"));
  await user.type(screen.getByLabelText("Question Title"), "Color");
  await user.type(screen.getByLabelText("Question", { exact: true }), "Pick blue.");
  await user.type(screen.getByLabelText("Choice 1", { exact: true }), "Red");
  await user.type(screen.getByLabelText("Choice 2", { exact: true }), "Green");
  await user.click(screen.getByRole("button", { name: "+ Add Choice" }));
  await user.type(screen.getByLabelText("Choice 3", { exact: true }), "Blue");
  await user.click(screen.getByRole("radio", { name: "Correct answer: Choice 3" }));
  await user.click(screen.getByRole("button", { name: "Remove choice 1" }));
  expect(screen.getByRole("radio", { name: "Correct answer: Choice 2" })).toBeChecked();
  await user.click(screen.getByRole("button", { name: "Save Question" }));

  const questions = changed.mock.lastCall![0] as QuizQuestion[];
  expect(questions[0]).toEqual(original);
  expect(questions[1]).toMatchObject({ _id: expect.stringMatching(/^draft-/), title: "Color", type: "MULTIPLE_CHOICE" });
  const saved = questions[1];
  if (saved.type !== "MULTIPLE_CHOICE") throw new Error("Wrong question type");
  expect(saved.choices.map((choice) => choice.text)).toEqual(["Green", "Blue"]);
  expect(saved.correctChoiceId).toBe(saved.choices[1]._id);
  expect(screen.getByRole("heading", { name: "2. Color" })).toBeInTheDocument();
  expect(screen.getByText("Total Points: 5")).toBeInTheDocument();
});

test("deleting an unopened new question restores the previous total and list", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  render(<Harness initial={[original]} changed={changed} />);
  await user.click(screen.getByRole("button", { name: "+ New Question" }));
  expect(screen.getByText("Total Points: 5")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Delete question 2" }));
  expect(changed).toHaveBeenLastCalledWith([original]);
  expect(screen.getByText("Total Points: 4")).toBeInTheDocument();
});

test("removing the correct choice requires explicitly selecting another answer", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  render(<Harness initial={[original]} changed={changed} />);
  await user.click(screen.getByRole("button", { name: "Edit question 1" }));
  await user.click(screen.getByRole("button", { name: "+ Add Choice" }));
  await user.type(screen.getByLabelText("Choice 3", { exact: true }), "Three");
  await user.click(screen.getByRole("button", { name: "Remove choice 2" }));
  await user.click(screen.getByRole("button", { name: "Update Question" }));

  expect(changed).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent("Choose one correct answer.");
  await user.click(screen.getByRole("radio", { name: "Correct answer: Choice 1" }));
  await user.click(screen.getByRole("button", { name: "Update Question" }));
  expect(changed).toHaveBeenCalledOnce();
});

test("canceling changes to an existing question preserves its saved title, body, and points", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  render(<Harness initial={[original]} changed={changed} />);
  await user.click(screen.getByRole("button", { name: "Edit question 1" }));
  await user.clear(screen.getByLabelText("Question Title"));
  await user.type(screen.getByLabelText("Question Title"), "Discarded title");
  await user.clear(screen.getByLabelText("Question", { exact: true }));
  await user.type(screen.getByLabelText("Question", { exact: true }), "Discarded body");
  await user.clear(screen.getByLabelText("Question Points"));
  await user.type(screen.getByLabelText("Question Points"), "10");
  await user.click(screen.getByRole("button", { name: "Cancel Question" }));

  expect(changed).not.toHaveBeenCalled();
  expect(screen.getByRole("heading", { name: "1. Original question" })).toBeInTheDocument();
  expect(screen.getByText("Choose the right value.")).toBeInTheDocument();
  expect(screen.getByText("Total Points: 4")).toBeInTheDocument();
});

test("switching to true/false retains common fields and permits zero points", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  render(<Harness initial={[original]} changed={changed} />);
  await user.click(screen.getByRole("button", { name: "Edit question 1" }));
  await user.selectOptions(screen.getByLabelText("Question Type"), "TRUE_FALSE");
  await user.click(screen.getByRole("radio", { name: "False" }));
  await user.clear(screen.getByLabelText("Question Points"));
  await user.type(screen.getByLabelText("Question Points"), "0");
  await user.click(screen.getByRole("button", { name: "Update Question" }));

  const saved = changed.mock.lastCall![0][0] as QuizQuestion;
  expect(saved).toEqual({ _id: original._id, title: original.title, question: original.question,
    points: 0, type: "TRUE_FALSE", correctAnswer: false });
  expect(screen.getByText("Total Points: 0")).toBeInTheDocument();
});

test("fill-in-the-blank supports adding and removing accepted answers", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  render(<Harness initial={[original]} changed={changed} />);
  await user.click(screen.getByRole("button", { name: "Edit question 1" }));
  await user.selectOptions(screen.getByLabelText("Question Type"), "FILL_IN_THE_BLANK");
  await user.type(screen.getByLabelText("Accepted answer 1", { exact: true }), "React");
  await user.click(screen.getByRole("button", { name: "+ Add Answer" }));
  await user.type(screen.getByLabelText("Accepted answer 2", { exact: true }), "React.js");
  await user.click(screen.getByRole("button", { name: "+ Add Answer" }));
  await user.click(screen.getByRole("button", { name: "Remove accepted answer 3" }));
  await user.click(screen.getByRole("button", { name: "Update Question" }));

  expect(changed.mock.lastCall![0][0]).toMatchObject({ type: "FILL_IN_THE_BLANK", answers: ["React", "React.js"] });
});

test("invalid question content does not leave editing mode or change the saved list", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  render(<Harness initial={[original]} changed={changed} />);
  await user.click(screen.getByRole("button", { name: "Edit question 1" }));
  await user.clear(screen.getByLabelText("Question Points"));
  await user.type(screen.getByLabelText("Question Points"), "-1");
  await user.click(screen.getByRole("button", { name: "Update Question" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Question points must be zero or greater.");
  expect(changed).not.toHaveBeenCalled();

  await user.clear(screen.getByLabelText("Question Points"));
  await user.type(screen.getByLabelText("Question Points"), "1");
  await user.clear(screen.getByLabelText("Question", { exact: true }));
  await user.type(screen.getByLabelText("Question", { exact: true }), "<p><br></p>");
  await user.click(screen.getByRole("button", { name: "Update Question" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Enter the question text.");
  expect(changed).not.toHaveBeenCalled();
});

test("deleting a question updates local questions and total points", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  render(<Harness initial={[original]} changed={changed} />);
  await user.click(screen.getByRole("button", { name: "Delete question 1" }));
  expect(changed).toHaveBeenCalledWith([]);
  expect(screen.getByText("Total Points: 0")).toBeInTheDocument();
  expect(screen.getByText(/No questions yet/)).toBeInTheDocument();
});
