"use client";

import { RichTextEditor } from "./RichTextEditor";
import { fromLocalDateTime, toLocalDateTime } from "./editor";
import type { AnswerVisibility, AssignmentGroup, QuizDraft, QuizType } from "./types";

const inputStyle = "w-full rounded border border-neutral-400 bg-white px-3 py-2 disabled:bg-neutral-100";

export default function QuizDetailsForm({ value, onChange, points, disabled = false }: {
  value: QuizDraft;
  onChange: (next: QuizDraft) => void;
  points: number;
  disabled?: boolean;
}) {
  const change = <K extends keyof QuizDraft>(key: K, next: QuizDraft[K]) => onChange({ ...value, [key]: next });

  return (
    <fieldset disabled={disabled} className="m-0 min-w-0 space-y-5 border-0 p-0">
      <div>
        <label htmlFor="wd-quiz-title" className="mb-1 block font-medium">Title</label>
        <input id="wd-quiz-title" value={value.title} onChange={(event) => change("title", event.target.value)}
          className={inputStyle} required />
      </div>
      <RichTextEditor id="wd-quiz-description" label="Description" value={value.description}
        onChange={(description) => change("description", description)} disabled={disabled} />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="wd-quiz-type" className="mb-1 block font-medium">Quiz Type</label>
          <select id="wd-quiz-type" value={value.quizType} className={inputStyle}
            onChange={(event) => change("quizType", event.target.value as QuizType)}>
            <option value="GRADED_QUIZ">Graded Quiz</option>
            <option value="PRACTICE_QUIZ">Practice Quiz</option>
            <option value="GRADED_SURVEY">Graded Survey</option>
            <option value="UNGRADED_SURVEY">Ungraded Survey</option>
          </select>
        </div>
        <div>
          <label htmlFor="wd-quiz-assignment-group" className="mb-1 block font-medium">Assignment Group</label>
          <select id="wd-quiz-assignment-group" value={value.assignmentGroup} className={inputStyle}
            onChange={(event) => change("assignmentGroup", event.target.value as AssignmentGroup)}>
            <option value="QUIZZES">Quizzes</option>
            <option value="EXAMS">Exams</option>
            <option value="ASSIGNMENTS">Assignments</option>
            <option value="PROJECT">Project</option>
          </select>
        </div>
      </div>
      <p className="rounded border bg-neutral-50 px-3 py-2"><strong>Points: {points}</strong>
        <span className="ml-2 text-sm text-neutral-600">Calculated from the questions.</span></p>

      <section aria-labelledby="wd-quiz-options" className="space-y-4 rounded border p-4">
        <h3 id="wd-quiz-options" className="m-0 font-semibold">Options</h3>
        <label className="flex items-center gap-2"><input type="checkbox" checked={value.shuffleAnswers}
          onChange={(event) => change("shuffleAnswers", event.target.checked)} />Shuffle Answers</label>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2"><input type="checkbox" checked={value.timeLimit !== null}
            onChange={(event) => change("timeLimit", event.target.checked ? 20 : null)} />Time Limit</label>
          {value.timeLimit !== null && <label className="flex items-center gap-2">Minutes
            <input type="number" min="1" step="1" value={Number.isFinite(value.timeLimit) ? value.timeLimit : ""}
              onChange={(event) => change("timeLimit", event.target.valueAsNumber)}
              className="w-24 rounded border border-neutral-400 px-3 py-1" />
          </label>}
        </div>
        <div className="space-y-2">
          <label className="flex items-center gap-2"><input type="checkbox" checked={value.multipleAttempts}
            onChange={(event) => change("multipleAttempts", event.target.checked)} />Allow Multiple Attempts</label>
          {value.multipleAttempts && <label className="flex flex-wrap items-center gap-3">How Many Attempts
            <input type="number" min="1" step="1" value={Number.isFinite(value.attemptLimit) ? value.attemptLimit : ""}
              onChange={(event) => change("attemptLimit", event.target.valueAsNumber)}
              className="w-24 rounded border border-neutral-400 px-3 py-1" />
          </label>}
        </div>
        <div className="max-w-md space-y-2">
          <label htmlFor="wd-quiz-answer-visibility" className="block">Show Correct Answers</label>
          <select id="wd-quiz-answer-visibility" value={value.showCorrectAnswers} className={inputStyle}
            onChange={(event) => change("showCorrectAnswers", event.target.value as AnswerVisibility)}>
            <option value="NEVER">Never</option>
            <option value="AFTER_SUBMISSION">After submission</option>
            <option value="AFTER_DUE_DATE">After the due date</option>
            <option value="AT_DATE">At a specified date</option>
          </select>
          {value.showCorrectAnswers === "AT_DATE" && <div>
            <label htmlFor="wd-quiz-answer-date" className="mb-1 block">Show Answers At</label>
            <input id="wd-quiz-answer-date" type="datetime-local" value={toLocalDateTime(value.showCorrectAnswersAt)}
              onChange={(event) => change("showCorrectAnswersAt", fromLocalDateTime(event.target.value))}
              className={inputStyle} />
          </div>}
        </div>
        <div className="max-w-md">
          <label htmlFor="wd-quiz-access-code" className="mb-1 block">Access Code</label>
          <input id="wd-quiz-access-code" value={value.accessCode} onChange={(event) => change("accessCode", event.target.value)}
            autoComplete="off" className={inputStyle} />
        </div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={value.oneQuestionAtATime}
          onChange={(event) => change("oneQuestionAtATime", event.target.checked)} />One Question at a Time</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={value.webcamRequired}
          onChange={(event) => change("webcamRequired", event.target.checked)} />Webcam Required</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={value.lockQuestionsAfterAnswering}
          onChange={(event) => change("lockQuestionsAfterAnswering", event.target.checked)} />Lock Questions After Answering</label>
      </section>

      <section aria-labelledby="wd-quiz-dates" className="rounded border p-4">
        <h3 id="wd-quiz-dates" className="mb-4 mt-0 font-semibold">Dates</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          {([
            ["dueAt", "Due"], ["availableAt", "Available From"], ["availableUntil", "Until"],
          ] as const).map(([field, label]) => <div key={field}>
            <label htmlFor={`wd-quiz-${field}`} className="mb-1 block">{label}</label>
            <input id={`wd-quiz-${field}`} type="datetime-local" value={toLocalDateTime(value[field])}
              onChange={(event) => change(field, fromLocalDateTime(event.target.value))} className={inputStyle} />
          </div>)}
        </div>
        <p className="mb-0 mt-3 text-sm text-neutral-600">Dates use your local time zone. Leave a date blank to keep it unset.</p>
      </section>
    </fieldset>
  );
}
