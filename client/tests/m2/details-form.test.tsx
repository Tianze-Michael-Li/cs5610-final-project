import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import QuizDetailsForm from "@/app/(kambaz)/courses/[cid]/quizzes/QuizDetailsForm";
import { createQuizDraft } from "@/app/(kambaz)/courses/[cid]/quizzes/editor";
import type { QuizDraft } from "@/app/(kambaz)/courses/[cid]/quizzes/types";

function Form({ onChange = () => {}, disabled = false }: {
  onChange?: (draft: QuizDraft) => void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState(createQuizDraft());
  return <QuizDetailsForm value={draft} points={12} disabled={disabled} onChange={(next) => {
    setDraft(next);
    onChange(next);
  }} />;
}

test("shows the required defaults and derived points instead of an editable points field", () => {
  render(<Form />);
  expect(screen.getByLabelText("Quiz Type")).toHaveValue("GRADED_QUIZ");
  expect(screen.getByLabelText("Assignment Group")).toHaveValue("QUIZZES");
  expect(screen.getByLabelText("Shuffle Answers")).toBeChecked();
  expect(screen.getByLabelText("Minutes")).toHaveValue(20);
  expect(screen.getByLabelText("Allow Multiple Attempts")).not.toBeChecked();
  expect(screen.getByLabelText("One Question at a Time")).toBeChecked();
  expect(screen.getByLabelText("Webcam Required")).not.toBeChecked();
  expect(screen.getByLabelText("Lock Questions After Answering")).not.toBeChecked();
  expect(screen.getByLabelText("Access Code")).toHaveValue("");
  expect(screen.getByText("Points: 12")).toBeInTheDocument();
  expect(screen.getAllByRole("spinbutton")).toHaveLength(1);
  expect(screen.getByRole("textbox", { name: "Description" })).toHaveAttribute("contenteditable", "true");
});

test("faculty can change metadata and enable attempt and timing controls", async () => {
  const user = userEvent.setup();
  render(<Form />);
  await user.clear(screen.getByLabelText("Title"));
  await user.type(screen.getByLabelText("Title"), "Week 2 Quiz");
  await user.selectOptions(screen.getByLabelText("Quiz Type"), "PRACTICE_QUIZ");
  await user.selectOptions(screen.getByLabelText("Assignment Group"), "EXAMS");
  expect(screen.getByLabelText("Title")).toHaveValue("Week 2 Quiz");
  expect(screen.getByLabelText("Quiz Type")).toHaveValue("PRACTICE_QUIZ");
  expect(screen.getByLabelText("Assignment Group")).toHaveValue("EXAMS");

  await user.click(screen.getByLabelText("Time Limit"));
  expect(screen.queryByLabelText("Minutes")).not.toBeInTheDocument();
  await user.click(screen.getByLabelText("Time Limit"));
  expect(screen.getByLabelText("Minutes")).toHaveValue(20);
  await user.click(screen.getByLabelText("Allow Multiple Attempts"));
  expect(screen.getByLabelText("How Many Attempts")).toHaveValue(1);
  await user.clear(screen.getByLabelText("How Many Attempts"));
  await user.type(screen.getByLabelText("How Many Attempts"), "3");
  expect(screen.getByLabelText("How Many Attempts")).toHaveValue(3);
});

test("answer reveal and quiz dates convert local input to an absolute timestamp and can be cleared", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<Form onChange={change} />);
  expect(screen.queryByLabelText("Show Answers At")).not.toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText("Show Correct Answers"), "AT_DATE");
  fireEvent.change(screen.getByLabelText("Show Answers At"), { target: { value: "2026-12-06T12:30" } });
  expect(change.mock.lastCall?.[0].showCorrectAnswersAt).toBe(new Date("2026-12-06T12:30").toISOString());
  fireEvent.change(screen.getByLabelText("Available From"), { target: { value: "2026-12-05T09:15" } });
  expect(change.mock.lastCall?.[0].availableAt).toBe(new Date("2026-12-05T09:15").toISOString());
  expect(screen.getByLabelText("Available From")).toHaveValue("2026-12-05T09:15");
  fireEvent.change(screen.getByLabelText("Available From"), { target: { value: "" } });
  expect(change.mock.lastCall?.[0].availableAt).toBeNull();
});

test("clearing a number stays invalid for the parent validator instead of silently becoming zero", () => {
  const change = vi.fn();
  render(<Form onChange={change} />);
  fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "" } });
  expect(change.mock.lastCall?.[0].timeLimit).toBeNaN();
  expect(screen.getByLabelText("Minutes")).toHaveValue(null);
});

test("a saving form disables native controls and the rich editor", () => {
  render(<Form disabled />);
  expect(screen.getByLabelText("Title")).toBeDisabled();
  expect(screen.getByLabelText("Quiz Type")).toBeDisabled();
  expect(screen.getByLabelText("Shuffle Answers")).toBeDisabled();
  expect(screen.getByRole("textbox", { name: "Description" })).toHaveAttribute("contenteditable", "false");
  expect(screen.getByRole("button", { name: "Bold Description" })).toBeDisabled();
});
