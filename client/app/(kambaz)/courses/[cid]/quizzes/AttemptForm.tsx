"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { AttemptAnswers, AttemptQuestion } from "./attemptTypes";
import { RichText } from "./RichTextEditor";

type Props = {
  questions: AttemptQuestion[];
  oneQuestionAtATime: boolean;
  lockQuestionsAfterAnswering: boolean;
  expiresAt: string | null;
  onSubmit: (answers: AttemptAnswers) => Promise<void>;
};

function secondsLeft(deadline: number) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

export default function AttemptForm({ questions, oneQuestionAtATime, lockQuestionsAfterAnswering, expiresAt, onSubmit }: Props) {
  const [answers, setAnswers] = useState<AttemptAnswers>({});
  const [position, setPosition] = useState(0);
  const [locked, setLocked] = useState<string[]>([]);
  const [status, setStatus] = useState<"answering" | "submitting" | "failed" | "submitted">("answering");
  const [error, setError] = useState("");
  const deadline = expiresAt ? Date.parse(expiresAt) : null;
  const [remaining, setRemaining] = useState(() => deadline === null ? null : secondsLeft(deadline));
  const inFlight = useRef(false);
  const submittedAnswers = useRef<AttemptAnswers | null>(null);

  const submit = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    submittedAnswers.current ??= { ...answers };
    setStatus("submitting");
    setError("");
    try {
      await onSubmit(submittedAnswers.current);
      setStatus("submitted");
    } catch (cause) {
      inFlight.current = false;
      setError(cause instanceof Error ? cause.message : "Unable to submit your answers. Please try again.");
      setStatus("failed");
    }
  };
  const onExpiry = useEffectEvent(() => {
    if (!submittedAnswers.current) void submit();
  });
  useEffect(() => {
    if (deadline === null) return;
    const tick = () => {
      const left = secondsLeft(deadline);
      setRemaining(left);
      if (left === 0) {
        window.clearInterval(timer);
        onExpiry();
      }
    };
    const timer = window.setInterval(tick, 250);
    tick();
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, [deadline]);

  const update = (id: string, value: string | boolean) => {
    if (submittedAnswers.current || locked.includes(id) || (deadline !== null && secondsLeft(deadline) === 0)) return;
    setAnswers((previous) => {
      const next = { ...previous, [id]: value };
      if (typeof value === "string" && !value.trim()) delete next[id];
      return next;
    });
  };
  const disabled = status !== "answering" || remaining === 0;
  const lockOnLeave = lockQuestionsAfterAnswering && !oneQuestionAtATime;
  const visible = oneQuestionAtATime ? questions.slice(position, position + 1) : questions;
  const canSubmit = !oneQuestionAtATime || position + 1 >= questions.length || status !== "answering";
  return <form aria-label="Quiz answers" className="space-y-4" onSubmit={(e) => {
    e.preventDefault();
    if (canSubmit) void submit();
  }}>
    {remaining !== null && <p className="font-medium">{remaining === 0 ? "Time is up." :
      `Time remaining: ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`}</p>}
    {oneQuestionAtATime && questions.length > 0 && <p>Question {position + 1} of {questions.length}</p>}
    {lockQuestionsAfterAnswering && questions.length > 1 && <p className="text-sm text-neutral-600">{oneQuestionAtATime
      ? "You cannot return to an earlier question after selecting Next."
      : "An answer locks when you leave the question."}</p>}
    {visible.map((question, index) => (
      <fieldset key={question._id} disabled={disabled || locked.includes(question._id)} tabIndex={lockOnLeave ? -1 : undefined}
        className="rounded border p-4" onBlur={(e) => {
          if (lockOnLeave && !e.currentTarget.contains(e.relatedTarget) &&
              answers[question._id] !== undefined && !locked.includes(question._id)) {
            setLocked((previous) => [...previous, question._id]);
          }
        }}>
        <legend className="px-1 font-semibold">{(oneQuestionAtATime ? position : index) + 1}. {question.title}</legend>
        <p className="text-sm text-neutral-600">{question.points} {question.points === 1 ? "point" : "points"}</p>
        <RichText html={question.question} className="my-3" />
        {question.type === "FILL_IN_THE_BLANK" ? (
          <label className="block">Your answer
            <input type="text" value={String(answers[question._id] ?? "")}
              onChange={(e) => update(question._id, e.target.value)} className="ml-2 max-w-full rounded border px-2 py-1" />
          </label>
        ) : (question.type === "TRUE_FALSE" ? [{ _id: true, text: "True" }, { _id: false, text: "False" }] :
          question.choices ?? []).map((choice) => <label key={String(choice._id)} className="my-1 flex items-center gap-2">
          <input type="radio" name={question._id} checked={answers[question._id] === choice._id}
            onChange={() => update(question._id, choice._id)} />{choice.text}
        </label>)}
        {lockOnLeave && <span className={`text-sm text-neutral-600 ${locked.includes(question._id) ? "" : "invisible"}`}>
          Answer locked
        </span>}
      </fieldset>
    ))}
    {!questions.length && <p>This quiz has no questions.</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="flex flex-wrap gap-3">
      {oneQuestionAtATime && position > 0 && !lockQuestionsAfterAnswering &&
        <button type="button" disabled={disabled} className="rounded border px-4 py-2" onClick={() => setPosition(position - 1)}>Previous</button>}
      {oneQuestionAtATime && position + 1 < questions.length && !disabled &&
        <button type="button" className="rounded border px-4 py-2" onClick={() => setPosition(position + 1)}>Next</button>}
      {canSubmit &&
        <button type="submit" disabled={status === "submitting" || status === "submitted"}
          className="rounded bg-red-700 px-4 py-2 text-white disabled:opacity-60">
          {status === "submitting" ? "Submitting…" : status === "submitted" ? "Submitted" : status === "failed" ? "Retry submission" : "Submit Quiz"}
        </button>}
    </div>
  </form>;
}
