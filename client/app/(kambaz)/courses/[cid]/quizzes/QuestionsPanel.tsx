"use client";

import { useState } from "react";
import QuestionEditor from "./QuestionEditor";
import { RichText } from "./RichTextEditor";
import { newQuestion } from "./questions";
import type { QuizQuestion } from "./types";

const typeNames = {
  MULTIPLE_CHOICE: "Multiple Choice",
  TRUE_FALSE: "True/False",
  FILL_IN_THE_BLANK: "Fill in the Blank",
};

export default function QuestionsPanel({ questions, onChange, disabled = false, onEditingChange }: {
  questions: QuizQuestion[];
  onChange: (next: QuizQuestion[]) => void;
  disabled?: boolean;
  onEditingChange?: (editing: boolean) => void;
}) {
  const [editing, setEditing] = useState<QuizQuestion | null>(null);
  const isNew = editing?._id.startsWith("draft-") && editing.question === "";

  const beginEdit = (question: QuizQuestion) => {
    setEditing(question);
    onEditingChange?.(true);
  };
  const finishEdit = () => {
    setEditing(null);
    onEditingChange?.(false);
  };
  const saveQuestion = (question: QuizQuestion) => {
    onChange(questions.map((item) => item._id === question._id ? question : item));
    finishEdit();
  };
  const cancelQuestion = () => {
    if (isNew && editing) onChange(questions.filter((item) => item._id !== editing._id));
    finishEdit();
  };
  const editor = editing && <QuestionEditor key={editing._id} question={editing} onSave={saveQuestion}
    onCancel={cancelQuestion} disabled={disabled} isNew={isNew} />;

  return (
    <section aria-label="Quiz questions">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Questions</h2>
        <p className="font-medium">Total Points: {questions.reduce((sum, question) => sum + question.points, 0)}</p>
      </div>
      <p className="mb-4 text-sm text-neutral-600">Update each question, then use Save to save the quiz. Saving questions does not publish the quiz.</p>
      {questions.length === 0 && !editing && <p className="mb-4 rounded border p-4">No questions yet. Click New Question to add one.</p>}
      <div className="space-y-4">
        {questions.map((question, index) => editing?._id === question._id ? editor : (
          <article key={question._id} className="rounded border border-neutral-300">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-neutral-100 px-4 py-3">
              <h3 className="break-words font-semibold">{index + 1}. {question.title}</h3>
              <div className="flex items-center gap-3 text-sm">
                <span>{question.points} pts</span>
                <button type="button" className="rounded border bg-white px-3 py-1" aria-label={`Edit question ${index + 1}`}
                  disabled={disabled || !!editing} onClick={() => beginEdit(question)}>Edit</button>
                <button type="button" className="rounded border bg-white px-3 py-1 text-red-700" aria-label={`Delete question ${index + 1}`}
                  disabled={disabled || !!editing} onClick={() => onChange(questions.filter((item) => item._id !== question._id))}>Delete</button>
              </div>
            </div>
            <div className="p-4">
              <p className="mb-2 text-sm text-neutral-600">{typeNames[question.type]}</p>
              {question.question ? <RichText html={question.question} /> : <p>Click Edit to write this question.</p>}
              {question.type === "MULTIPLE_CHOICE" && question.question && <ul className="mt-3 list-none space-y-2 p-0">
                {question.choices.map((choice) => <li key={choice._id} className="whitespace-pre-wrap">
                  <span aria-hidden="true">{choice._id === question.correctChoiceId ? "✓ " : "○ "}</span>
                  {choice.text}{choice._id === question.correctChoiceId && <span className="ml-2 text-sm text-green-700">(Correct answer)</span>}
                </li>)}
              </ul>}
              {question.type === "TRUE_FALSE" && <p className="mt-3 text-sm">Correct answer: {question.correctAnswer ? "True" : "False"}</p>}
              {question.type === "FILL_IN_THE_BLANK" && <p className="mt-3 text-sm">Accepted answers: {question.answers.join(", ")}</p>}
            </div>
          </article>
        ))}
      </div>
      {editing && <p role="status" className="mt-4 text-sm text-neutral-600">Save or cancel the open question before saving the quiz or adding another question.</p>}
      <button type="button" className="mt-5 rounded border bg-neutral-100 px-4 py-2" disabled={disabled || !!editing}
        onClick={() => onChange([...questions, newQuestion()])}>+ New Question</button>
    </section>
  );
}
