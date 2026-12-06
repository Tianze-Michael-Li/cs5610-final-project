"use client";

import axios from "axios";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAccountContext } from "../../../account/AccountContext";
import { findQuizById, quizRequestError } from "./client";
import { formatQuizDate } from "./list";
import { RichText } from "./RichTextEditor";
import type { QuizDetails } from "./types";
import { attemptError, readAttemptStatus, startAttempt, submitAttempt } from "./attemptClient";
import type { AttemptStatus } from "./attemptClient";
import type { AttemptAnswers, AttemptResult } from "./attemptTypes";
import AttemptForm from "./AttemptForm";
import AttemptResultView from "./AttemptResultView";

export default function StudentAttemptPage() {
  const { cid, qid } = useParams<{ cid: string; qid: string }>();
  const { currentUser } = useAccountContext();
  if (!currentUser) return <p><Link href="/account/signin" className="text-red-700 underline">Sign in</Link> to take this quiz.</p>;
  if (currentUser.role !== "STUDENT") return <p role="alert">Only students can take a graded attempt.</p>;
  return <StudentQuiz key={JSON.stringify([currentUser._id, cid, qid])} cid={cid} qid={qid} />;
}

function StudentQuiz({ cid, qid }: { cid: string; qid: string }) {
  const [quizDetails, setQuizDetails] = useState<QuizDetails | null>(null);
  const [status, setStatus] = useState<AttemptStatus | null>(null);
  const [lastSubmission, setLastSubmission] = useState<AttemptResult | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [accessCode, setAccessCode] = useState("");
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const detailsUrl = `/courses/${encodeURIComponent(cid)}/quizzes/${encodeURIComponent(qid)}`;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const quiz = await findQuizById(qid, controller.signal);
      if (controller.signal.aborted) return;
      if (quiz.course !== cid || quiz._id !== qid || !quiz.published) {
        setLoadError("This quiz is unavailable in this course.");
        return;
      }
      setQuizDetails(quiz);
      const next = await readAttemptStatus(qid, controller.signal);
      if (!controller.signal.aborted) {
        setStatus(next);
        setLastSubmission(null);
      }
    }
    load().catch((error) => {
      if (!controller.signal.aborted) setLoadError(attemptError(error,
        "Unable to load your quiz attempts. Please try again."));
    });
    return () => controller.abort();
  }, [cid, qid, reload]);

  function refresh() {
    setStatus(null);
    setStartError("");
    setLoadError("");
    setReload((value) => value + 1);
  }

  async function start() {
    if (!status?.canStart || status.attemptsUsed >= status.attemptLimit || starting) return;
    setStarting(true);
    setStartError("");
    try {
      const active = await startAttempt(qid, status.requiresAccessCode ? accessCode : undefined);
      setStatus({ ...status, active });
      setAccessCode("");
    } catch (error) {
      setStartError(attemptError(error, "Unable to start this attempt. Please try again."));
    } finally {
      setStarting(false);
    }
  }

  async function submit(answers: AttemptAnswers) {
    if (!status?.active) return;
    try {
      const result = await submitAttempt(qid, status.active._id, answers);
      setLastSubmission(result);
      refresh();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 410) {
        refresh();
        return;
      }
      throw new Error(attemptError(error, quizRequestError(error, "Unable to submit. Your answers are still here. Try again.")));
    }
  }

  const latest = status?.latest ?? lastSubmission;
  const scoreOnly = status && !latest ? quizDetails?.latestAttempt : null;
  return <section className="max-w-3xl space-y-5">
    <Link href={detailsUrl} className="text-red-700 underline">Back to quiz details</Link>
    <h1 className="text-2xl font-semibold">{quizDetails?.title || "Quiz"}</h1>
    {status?.active && quizDetails?.description && <RichText html={quizDetails.description} />}
    {loadError && <div role="alert" className="space-y-2">
      <p>{loadError}</p>
      <button className="rounded border px-3 py-2" onClick={refresh}>Try again</button>
    </div>}
    {!status && !loadError && <p role="status">Loading your attempt status…</p>}
    {status?.active
      ? <AttemptForm key={status.active._id} questions={status.active.questions}
          oneQuestionAtATime={status.active.oneQuestionAtATime}
          lockQuestionsAfterAnswering={status.active.lockQuestionsAfterAnswering}
          expiresAt={status.active.expiresAt} onSubmit={submit} />
      : <>
        {latest && <AttemptResultView result={latest} />}
        {scoreOnly && <section aria-label="Previous score">
          <h2 className="text-xl font-semibold">Last score: {scoreOnly.score}</h2>
          <p>Submitted <time dateTime={scoreOnly.submittedAt}>{formatQuizDate(scoreOnly.submittedAt)}</time></p>
          <p>Individual answers are unavailable for this attempt.</p>
        </section>}
        {status && <div className="space-y-3">
          <p>Attempts used: {status.attemptsUsed} of {status.attemptLimit}</p>
          {status.canStart && status.attemptsUsed < status.attemptLimit
            ? <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void start(); }}>
                {status.requiresAccessCode && <label className="block">Access code
                  <input className="ml-3 rounded border p-2" type="password" autoComplete="off" required
                    disabled={starting} value={accessCode} onChange={(event) => setAccessCode(event.target.value)} />
                </label>}
                <button disabled={starting} className="rounded bg-red-700 px-4 py-2 text-white disabled:opacity-50">
                  {starting ? "Starting…" : (latest || scoreOnly) ? "Retake quiz" : "Start quiz"}
                </button>
              </form>
            : <p>{status.reason || (status.attemptsUsed >= status.attemptLimit
              ? "You have used all your attempts." : "This quiz is not available to start.")}</p>}
          {startError && <div role="alert"><p>{startError}</p>
            <button className="text-red-700 underline" onClick={refresh}>Refresh attempt status</button>
          </div>}
        </div>}
      </>}
  </section>;
}
