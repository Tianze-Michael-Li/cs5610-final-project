"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAccountContext } from "../../../account/AccountContext";
import * as client from "./client";
import { createQuizDraft, totalPoints, validateQuizDraft } from "./editor";
import { questionError } from "./questions";
import QuizDetailsForm from "./QuizDetailsForm";
import QuestionsPanel from "./QuestionsPanel";
import type { QuizDetails, QuizDraft, QuizQuestion } from "./types";

type EditorData = {
  key: string;
  quiz: QuizDetails | null;
  draft: QuizDraft;
  questions: QuizQuestion[];
  error: string;
};

export default function QuizEditor({ initialTab = "details" }: { initialTab?: "details" | "questions" }) {
  const { cid, qid } = useParams<{ cid: string; qid: string }>();
  const router = useRouter();
  const { currentUser } = useAccountContext();
  const [tab, setTab] = useState(initialTab);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [questionEditing, setQuestionEditing] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [data, setData] = useState<EditorData>({
    key: "", quiz: null, draft: createQuizDraft(), questions: [], error: "",
  });
  const key = `${cid}:${qid}:${currentUser?._id}:${currentUser?.role}:${retry}`;
  const activeKey = useRef("");
  const basePath = `/courses/${encodeURIComponent(cid)}/quizzes`;

  useEffect(() => {
    activeKey.current = key;
    if (currentUser?.role !== "FACULTY") return;
    const controller = new AbortController();
    Promise.all([
      client.findQuizById(qid, controller.signal),
      client.findQuestionsForQuiz(qid, controller.signal),
    ]).then(([quiz, questions]) => {
      if (controller.signal.aborted) return;
      if (quiz.course !== cid) throw new Error("Quiz belongs to another course");
      setData({ key, quiz, draft: createQuizDraft(quiz), questions, error: "" });
      setBusy(false);
      setSaveError("");
      setQuestionEditing(false);
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setData({ key, quiz: null, draft: createQuizDraft(), questions: [],
          error: client.quizRequestError(error, "Unable to load the quiz editor. Please try again.") });
      }
    });
    return () => { controller.abort(); activeKey.current = ""; };
  }, [cid, qid, currentUser?._id, currentUser?.role, key]);

  const save = async (publish: boolean) => {
    if (busy || questionEditing || data.key !== key || !data.quiz) return;
    const error = validateQuizDraft(data.draft) || data.questions.map(questionError).find(Boolean);
    if (error) { setSaveError(error); return; }
    setBusy(true);
    setSaveError("");
    try {
      const saved = await client.updateQuiz(qid, {
        ...data.draft,
        title: data.draft.title.trim(),
        attemptLimit: data.draft.multipleAttempts ? data.draft.attemptLimit : 1,
        showCorrectAnswersAt: data.draft.showCorrectAnswers === "AT_DATE" ? data.draft.showCorrectAnswersAt : null,
        questions: data.questions,
        published: publish || data.quiz.published,
      });
      if (activeKey.current !== key) return;
      if (saved.course !== cid || saved._id !== qid) throw new Error("Invalid saved quiz");
      router.push(publish ? basePath : `${basePath}/${encodeURIComponent(saved._id)}`);
    } catch (error) {
      if (activeKey.current === key) {
        setSaveError(client.quizRequestError(error, "Unable to save the quiz. Your changes are still here. Please try again."));
      }
    } finally {
      if (activeKey.current === key) setBusy(false);
    }
  };

  if (!currentUser) return <p><Link href="/account/signin" className="text-red-600 underline">Sign in</Link> to edit quizzes.</p>;
  if (currentUser.role !== "FACULTY") return <p role="alert">Only faculty can edit quizzes.</p>;
  if (data.key !== key) return <p role="status">Loading quiz editor…</p>;
  if (data.error) return <div role="alert">
    <p>{data.error}</p>
    <button type="button" className="mt-3 rounded border px-3 py-2" onClick={() => setRetry(retry + 1)}>Try again</button>
    <Link href={basePath} className="ml-4 text-red-600 underline">Back to Quizzes</Link>
  </div>;

  return <section aria-labelledby="wd-quiz-editor-heading" className="max-w-4xl">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 id="wd-quiz-editor-heading" className="text-2xl font-semibold">Edit Quiz</h1>
      <p>{data.quiz?.published ? "Published" : "Not Published"} · Points: {totalPoints(data.questions)}</p>
    </div>
    <div role="tablist" aria-label="Quiz editor" className="mb-6 flex border-b">
      {(["details", "questions"] as const).map((name) => <button type="button" key={name}
        id={`wd-quiz-${name}-tab`} role="tab" aria-selected={tab === name}
        aria-controls={`wd-quiz-${name}-panel`} disabled={busy || questionEditing}
        onClick={() => { setTab(name); setSaveError(""); }}
        className={`border-b-2 px-5 py-3 ${tab === name ? "border-red-600 font-semibold text-red-700" : "border-transparent text-neutral-600"}`}>
        {name === "details" ? "Details" : "Questions"}
      </button>)}
    </div>
    <div role="tabpanel" id={`wd-quiz-${tab}-panel`} aria-labelledby={`wd-quiz-${tab}-tab`}>
      {tab === "details"
        ? <QuizDetailsForm value={data.draft} points={totalPoints(data.questions)} disabled={busy}
            onChange={(draft) => setData((previous) => ({ ...previous, draft }))} />
        : <QuestionsPanel questions={data.questions} disabled={busy} onEditingChange={setQuestionEditing}
            onChange={(questions) => {
              setSaveError("");
              setData((previous) => ({ ...previous, questions }));
            }} />}
    </div>
    {saveError && <p role="alert" className="mt-5 rounded border border-red-300 bg-red-50 p-3 text-red-800">{saveError}</p>}
    <div className="mt-6 flex flex-wrap justify-end gap-3 border-t pt-5">
      <button type="button" disabled={busy} onClick={() => router.push(basePath)} className="rounded border bg-neutral-100 px-4 py-2">Cancel</button>
      <button type="button" disabled={busy || questionEditing} onClick={() => save(true)} className="rounded border px-4 py-2">Save and Publish</button>
      <button type="button" disabled={busy || questionEditing} onClick={() => save(false)} className="rounded bg-red-700 px-5 py-2 text-white">{busy ? "Saving…" : "Save"}</button>
    </div>
  </section>;
}
