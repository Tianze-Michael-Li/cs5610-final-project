"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAccountContext } from "../../../account/AccountContext";
import * as client from "./client";
import { createQuizDraft } from "./editor";
import { formatQuizDate, quizAvailability } from "./list";
import { RichText } from "./RichTextEditor";
import type { QuizDetails } from "./types";

const quizTypes = { GRADED_QUIZ: "Graded Quiz", PRACTICE_QUIZ: "Practice Quiz", GRADED_SURVEY: "Graded Survey", UNGRADED_SURVEY: "Ungraded Survey" };
const groups = { QUIZZES: "Quizzes", EXAMS: "Exams", ASSIGNMENTS: "Assignments", PROJECT: "Project" };
const answerVisibility = { NEVER: "Never", AFTER_SUBMISSION: "After submission", AFTER_DUE_DATE: "After due date", AT_DATE: "At a specified date" };
const yesNo = (value: boolean) => value ? "Yes" : "No";

export default function QuizDetailsPage() {
  const { cid, qid } = useParams<{ cid: string; qid: string }>();
  const { currentUser } = useAccountContext();
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{ key: string; quiz: QuizDetails | null; error: string }>({ key: "", quiz: null, error: "" });
  const key = `${cid}:${qid}:${currentUser?._id}:${currentUser?.role}:${retry}`;
  const faculty = currentUser?.role === "FACULTY";
  const allowed = faculty || currentUser?.role === "STUDENT";
  const basePath = `/courses/${encodeURIComponent(cid)}/quizzes`;

  useEffect(() => {
    if (!currentUser?._id || !allowed) return;
    const controller = new AbortController();
    client.findQuizById(qid, controller.signal).then((quiz) => {
      if (controller.signal.aborted) return;
      if (quiz.course !== cid || (!faculty && !quiz.published)) throw new Error("Quiz is not available");
      setResult({ key, quiz, error: "" });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ key, quiz: null,
        error: client.quizRequestError(error, "Unable to load this quiz. Please try again.") });
    });
    return () => controller.abort();
  }, [cid, qid, currentUser?._id, allowed, faculty, key]);

  if (!currentUser) return <p><Link href="/account/signin" className="text-red-600 underline">Sign in</Link> to view this quiz.</p>;
  if (!allowed) return <p role="alert">You do not have permission to view this quiz.</p>;
  if (result.key !== key) return <p role="status">Loading quiz details…</p>;
  if (result.error || !result.quiz) return <div role="alert">
    <p>{result.error || "This quiz could not be found."}</p>
    <button type="button" className="mt-3 rounded border px-3 py-2" onClick={() => setRetry(retry + 1)}>Try again</button>
    <Link href={basePath} className="ml-4 text-red-600 underline">Back to Quizzes</Link>
  </div>;

  const quiz = result.quiz;
  const settings = createQuizDraft(quiz);
  const properties: [string, string | number][] = [
    ["Quiz Type", quizTypes[settings.quizType]], ["Points", quiz.points],
    ["Assignment Group", groups[settings.assignmentGroup]], ["Shuffle Answers", yesNo(settings.shuffleAnswers)],
    ["Time Limit", settings.timeLimit === null ? "No time limit" : `${settings.timeLimit} Minutes`],
    ["Multiple Attempts", yesNo(settings.multipleAttempts)],
    ["How Many Attempts", settings.multipleAttempts ? settings.attemptLimit : 1],
    ["Show Correct Answers", settings.showCorrectAnswers === "AT_DATE"
      ? `${answerVisibility.AT_DATE}: ${formatQuizDate(settings.showCorrectAnswersAt)}` : answerVisibility[settings.showCorrectAnswers]],
    ["Access Code", settings.accessCode || "None"],
    ["One Question at a Time", yesNo(settings.oneQuestionAtATime)], ["Webcam Required", yesNo(settings.webcamRequired)],
    ["Lock Questions After Answering", yesNo(settings.lockQuestionsAfterAnswering)],
  ];

  return <section aria-labelledby="wd-quiz-title" className="max-w-4xl">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
      <h1 id="wd-quiz-title" className="break-words text-2xl font-semibold">{quiz.title}</h1>
      {faculty && <div className="flex items-center gap-3">
        <span className={quiz.published ? "text-green-700" : "text-neutral-600"}>{quiz.published ? "Published" : "Not Published"}</span>
        <button type="button" disabled title="Preview will be available with quiz taking" className="rounded border px-4 py-2 disabled:opacity-50">Preview</button>
        <Link href={`${basePath}/${encodeURIComponent(qid)}/edit`} className="rounded border bg-neutral-100 px-4 py-2">Edit</Link>
      </div>}
    </div>
    <RichText html={settings.description} className="mb-6 break-words" />
    {faculty ? <dl className="mb-6 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
      {properties.map(([label, value]) => <div key={label} className="contents">
        <dt className="font-semibold sm:text-right">{label}</dt><dd className="m-0 break-words">{value}</dd>
      </div>)}
    </dl> : <div className="mb-5 space-y-2">
      <p>{quizAvailability(quiz)} · {quiz.points} pts · {quiz.questionCount} questions</p>
      <p>{quiz.latestAttempt ? `Last score: ${quiz.latestAttempt.score} / ${quiz.points}` : "Not taken"}</p>
      <button type="button" disabled title="Quiz taking will be available in the next increment" className="rounded bg-red-700 px-5 py-2 text-white disabled:opacity-50">Take the Quiz</button>
    </div>}
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead><tr className="border-y"><th className="p-3">Due</th><th className="p-3">Available from</th><th className="p-3">Until</th></tr></thead>
        <tbody><tr className="border-b"><td className="p-3">{formatQuizDate(quiz.dueAt)}</td><td className="p-3">{formatQuizDate(quiz.availableAt)}</td><td className="p-3">{formatQuizDate(quiz.availableUntil)}</td></tr></tbody>
      </table>
    </div>
    <Link href={basePath} className="mt-5 inline-block text-red-600 underline">Back to Quizzes</Link>
  </section>;
}
