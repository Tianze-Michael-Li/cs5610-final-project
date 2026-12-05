"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAccountContext } from "../../../account/AccountContext";
import * as client from "./client";
import { gradePreview, preparePreview } from "./preview";
import { RichText } from "./RichTextEditor";
import AttemptForm from "./AttemptForm";
import AttemptResultView from "./AttemptResultView";
import type { AttemptResult } from "./attemptTypes";
import type { QuizDetails } from "./types";

type Preview = { quiz: QuizDetails; items: ReturnType<typeof preparePreview>; expiresAt: string | null };

export default function FacultyPreview() {
  const { cid, qid } = useParams<{ cid: string; qid: string }>();
  const { currentUser } = useAccountContext();
  const [retry, setRetry] = useState(0);

  if (!currentUser) return <p><Link href="/account/signin" className="text-red-700 underline">Sign in</Link> to preview this quiz.</p>;
  if (currentUser.role !== "FACULTY") return <p role="alert">Only faculty can preview quizzes.</p>;
  return <PreviewSession key={JSON.stringify([cid, qid, currentUser._id, retry])}
    cid={cid} qid={qid} onRetry={() => setRetry((value) => value + 1)} />;
}

function PreviewSession({ cid, qid, onRetry }: { cid: string; qid: string; onRetry: () => void }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [error, setError] = useState("");
  const path = `/courses/${encodeURIComponent(cid)}/quizzes/${encodeURIComponent(qid)}`;

  useEffect(() => {
    const controller = new AbortController();
    async function loadPreview() {
      const quiz = await client.findQuizById(qid, controller.signal);
      if (controller.signal.aborted) return;
      if (quiz.course !== cid || quiz._id !== qid) {
        setError("This quiz could not be found in this course.");
        return;
      }
      const questions = await client.findQuestionsForQuiz(qid, controller.signal);
      if (controller.signal.aborted) return;
      setPreview({
        quiz, items: preparePreview(questions, quiz.shuffleAnswers),
        expiresAt: quiz.timeLimit == null ? null : new Date(Date.now() + quiz.timeLimit * 60_000).toISOString(),
      });
    }
    loadPreview().catch((err) => {
      if (!controller.signal.aborted) setError(client.quizRequestError(err, "Unable to load the quiz preview."));
    });
    return () => controller.abort();
  }, [cid, qid]);

  if (error) return <div role="alert"><p>{error}</p>
    <button type="button" onClick={onRetry} className="mt-3 rounded border px-3 py-2">Try again</button>
  </div>;
  if (!preview) return <p role="status">Loading quiz preview…</p>;

  const { quiz, items, expiresAt } = preview;
  return <section className="max-w-4xl">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
      <h1 className="break-words text-2xl font-semibold">{quiz.title} — Preview</h1>
      <Link href={`${path}/edit?tab=questions`} className="rounded border bg-neutral-100 px-4 py-2">Edit Quiz</Link>
    </div>
    <RichText html={quiz.description} className="mb-4 break-words" />
    {result ? <AttemptResultView result={result} /> : items.length === 0 ? <p>No questions yet.</p> :
      <AttemptForm questions={items.map((item) => item.question)} expiresAt={expiresAt}
        oneQuestionAtATime={quiz.oneQuestionAtATime} lockQuestionsAfterAnswering={quiz.lockQuestionsAfterAnswering}
        onSubmit={async (answers) => setResult(gradePreview(items, answers, quiz))} />}
    <Link href={path} className="mt-5 inline-block text-red-700 underline">Back to quiz details</Link>
  </section>;
}
