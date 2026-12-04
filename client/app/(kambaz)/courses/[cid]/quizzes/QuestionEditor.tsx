"use client";

import { useState } from "react";
import { RichTextEditor } from "./RichTextEditor";
import { changeQuestionType, questionError } from "./questions";
import type { QuizQuestion } from "./types";

export default function QuestionEditor({ question, onSave, onCancel, disabled = false, isNew = false }: {
  question: QuizQuestion;
  onSave: (question: QuizQuestion) => void;
  onCancel: () => void;
  disabled?: boolean;
  isNew?: boolean;
}) {
  const [draft, setDraft] = useState<QuizQuestion>(() => structuredClone(question));
  const [points, setPoints] = useState(String(question.points));
  const [error, setError] = useState("");
  const id = `wd-question-${question._id}`;
  const inputClass = "w-full rounded border border-neutral-300 px-3 py-2";

  const save = () => {
    const updated = { ...draft, title: draft.title.trim(), points: points.trim() ? Number(points) : NaN };
    const message = questionError(updated);
    if (message) { setError(message); return; }
    onSave(updated);
  };

  return (
    <section aria-label="Question editor" className="rounded border border-neutral-300 bg-white p-4">
      <fieldset disabled={disabled} className="min-w-0 border-0 p-0">
        <legend className="mb-4 text-lg font-semibold">{isNew ? "New Question" : "Edit Question"}</legend>
        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          <label htmlFor={`${id}-title`} className="block text-sm font-medium">
            Question Title
            <input id={`${id}-title`} className={`${inputClass} mt-1`} value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          </label>
          <label htmlFor={`${id}-type`} className="block text-sm font-medium">
            Question Type
            <select id={`${id}-type`} className={`${inputClass} mt-1`} value={draft.type}
              onChange={(event) => setDraft(changeQuestionType(draft, event.target.value as QuizQuestion["type"]))}>
              <option value="MULTIPLE_CHOICE">Multiple Choice</option>
              <option value="TRUE_FALSE">True/False</option>
              <option value="FILL_IN_THE_BLANK">Fill in the Blank</option>
            </select>
          </label>
        </div>
        <label htmlFor={`${id}-points`} className="mb-4 block text-sm font-medium">
          Question Points
          <input id={`${id}-points`} className={`${inputClass} mt-1 max-w-32 block`} type="number" min="0" step="any"
            value={points} onChange={(event) => setPoints(event.target.value)} />
        </label>
        <RichTextEditor id={`${id}-body`} label="Question" value={draft.question}
          onChange={(value) => setDraft({ ...draft, question: value })} disabled={disabled} />

        {draft.type === "MULTIPLE_CHOICE" && (
          <fieldset className="mt-5 min-w-0 border-0 p-0">
            <legend className="font-semibold">Choices</legend>
            <p className="mb-3 text-sm text-neutral-600">Select the radio button for the one correct answer.</p>
            <div className="space-y-3">
              {draft.choices.map((choice, index) => (
                <div key={choice._id} className="flex items-start gap-3">
                  <input type="radio" name={`${id}-correct-choice`} className="mt-3"
                    aria-label={`Correct answer: Choice ${index + 1}`} checked={draft.correctChoiceId === choice._id}
                    onChange={() => setDraft({ ...draft, correctChoiceId: choice._id })} />
                  <label className="min-w-0 flex-1 text-sm" htmlFor={`${id}-choice-${choice._id}`}>
                    Choice {index + 1}
                    <textarea id={`${id}-choice-${choice._id}`} className={`${inputClass} mt-1`} rows={2} value={choice.text}
                      onChange={(event) => setDraft({ ...draft, choices: draft.choices.map((item) =>
                        item._id === choice._id ? { ...item, text: event.target.value } : item) })} />
                  </label>
                  <button type="button" aria-label={`Remove choice ${index + 1}`} className="mt-6 rounded border px-2 py-1 text-sm text-red-700"
                    onClick={() => setDraft({ ...draft,
                      choices: draft.choices.filter((item) => item._id !== choice._id),
                      correctChoiceId: draft.correctChoiceId === choice._id ? "" : draft.correctChoiceId,
                    })}>Remove</button>
                </div>
              ))}
            </div>
            <button type="button" className="mt-3 rounded border px-3 py-1.5 text-sm"
              onClick={() => setDraft({ ...draft, choices: [...draft.choices, { _id: crypto.randomUUID(), text: "" }] })}>+ Add Choice</button>
          </fieldset>
        )}

        {draft.type === "TRUE_FALSE" && (
          <fieldset className="mt-5 border-0 p-0">
            <legend className="mb-2 font-semibold">Correct Answer</legend>
            {[true, false].map((value) => (
              <label key={String(value)} className="mr-6 inline-flex items-center gap-2">
                <input type="radio" name={`${id}-true-false`} checked={draft.correctAnswer === value}
                  onChange={() => setDraft({ ...draft, correctAnswer: value })} />
                {value ? "True" : "False"}
              </label>
            ))}
          </fieldset>
        )}

        {draft.type === "FILL_IN_THE_BLANK" && (
          <fieldset className="mt-5 min-w-0 border-0 p-0">
            <legend className="font-semibold">Accepted Answers</legend>
            <p className="mb-3 text-sm text-neutral-600">List the answers accepted for the blank. Matching is case insensitive.</p>
            <div className="space-y-3">
              {draft.answers.map((answer, index) => (
                <div key={index} className="flex items-end gap-3">
                  <label htmlFor={`${id}-answer-${index}`} className="min-w-0 flex-1 text-sm">
                    Accepted answer {index + 1}
                    <input id={`${id}-answer-${index}`} className={`${inputClass} mt-1`} value={answer}
                      onChange={(event) => setDraft({ ...draft, answers: draft.answers.map((item, position) =>
                        position === index ? event.target.value : item) })} />
                  </label>
                  <button type="button" aria-label={`Remove accepted answer ${index + 1}`} className="rounded border px-2 py-2 text-sm text-red-700"
                    onClick={() => setDraft({ ...draft, answers: draft.answers.filter((_, position) => position !== index) })}>Remove</button>
                </div>
              ))}
            </div>
            <button type="button" className="mt-3 rounded border px-3 py-1.5 text-sm"
              onClick={() => setDraft({ ...draft, answers: [...draft.answers, ""] })}>+ Add Answer</button>
          </fieldset>
        )}

        {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
        <div className="mt-5 flex justify-end gap-3 border-t pt-4">
          <button type="button" className="rounded border bg-neutral-100 px-4 py-2" onClick={onCancel}>Cancel Question</button>
          <button type="button" className="rounded border border-red-700 bg-red-700 px-4 py-2 text-white" onClick={save}>
            {isNew ? "Save Question" : "Update Question"}
          </button>
        </div>
      </fieldset>
    </section>
  );
}
