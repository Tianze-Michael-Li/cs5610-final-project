"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FaSearch } from "react-icons/fa";
import { useAccountContext } from "../../../account/AccountContext";
import * as client from "./client";
import { sortQuizzes } from "./list";
import QuizRow from "./QuizRow";
import type { QuizListItem, QuizSort } from "./types";

type QuizResult = {
  key: string;
  quizzes: QuizListItem[];
  error: string;
};

export default function Quizzes() {
  const { cid } = useParams<{ cid: string }>();
  const router = useRouter();
  const { currentUser } = useAccountContext();
  const userId = currentUser?._id ?? "";
  const role = currentUser?.role ?? "";
  const student = role === "STUDENT";
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<QuizSort>("name");
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [result, setResult] = useState<QuizResult>({ key: "", quizzes: [], error: "" });
  const [action, setAction] = useState({ key: "", busy: false, error: "" });
  const [deleteTarget, setDeleteTarget] = useState<{ key: string; quiz: QuizListItem } | null>(null);
  const requestController = useRef<AbortController | null>(null);
  const actionInProgress = useRef<AbortSignal | null>(null);
  const requestKey = `${cid}:${userId}:${role}:${retry}`;
  const busy = action.key === requestKey && action.busy;

  useEffect(() => {
    if (!userId || (role !== "FACULTY" && role !== "STUDENT")) return;
    const controller = new AbortController();
    requestController.current = controller;
    client.findQuizzesForCourse(cid, controller.signal).then((quizzes) => {
      if (!controller.signal.aborted) {
        setResult({ key: requestKey, quizzes, error: "" });
      }
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setResult({ key: requestKey, quizzes: [], error: client.quizLoadError(error) });
      }
    });
    return () => {
      controller.abort();
      setAction((current) => current.key === requestKey ? { key: "", busy: false, error: "" } : current);
      setDeleteTarget(null);
    };
  }, [cid, userId, role, requestKey]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const manageQuiz = async (operation: "create" | "publish" | "delete", quiz?: QuizListItem) => {
    const signal = requestController.current?.signal;
    if (role !== "FACULTY" || !signal || signal.aborted || actionInProgress.current === signal) return;
    actionInProgress.current = signal;
    setAction({ key: requestKey, busy: true, error: "" });
    try {
      if (operation === "create") {
        const created = await client.createQuiz(cid);
        if (!signal.aborted) {
          router.push(`/courses/${encodeURIComponent(cid)}/quizzes/${encodeURIComponent(created._id)}/edit`);
        }
      } else if (quiz && operation === "publish") {
        const updated = await client.updateQuiz(quiz._id, { published: !quiz.published });
        if (!signal.aborted) setResult((current) => current.key === requestKey ? {
          ...current, quizzes: current.quizzes.map((item) => item._id === quiz._id ? updated : item),
        } : current);
      } else if (quiz && operation === "delete") {
        await client.deleteQuiz(quiz._id);
        if (!signal.aborted) {
          setResult((current) => current.key === requestKey ? {
            ...current, quizzes: current.quizzes.filter((item) => item._id !== quiz._id),
          } : current);
          setDeleteTarget(null);
        }
      }
      if (!signal.aborted) setAction({ key: requestKey, busy: false, error: "" });
    } catch (error) {
      if (!signal.aborted) {
        const sessionError = client.quizLoadError(error);
        const message = sessionError.startsWith("Your session") || sessionError.includes("permission")
          ? sessionError : `Unable to ${operation === "publish" && quiz?.published ? "unpublish" : operation} the quiz. Please try again.`;
        setAction({ key: requestKey, busy: false, error: message });
      }
    } finally {
      if (actionInProgress.current === signal) actionInProgress.current = null;
    }
  };

  if (!currentUser) {
    return <p><Link href="/account/signin" className="text-red-600 underline">Sign in</Link> to view quizzes.</p>;
  }
  if (role !== "FACULTY" && role !== "STUDENT") {
    return <p role="alert">You do not have permission to view quizzes.</p>;
  }
  if (result.key !== requestKey) return <p role="status">Loading quizzes…</p>;
  if (result.error) {
    return (
      <div role="alert">
        <p>{result.error}</p>
        <button type="button" className="mt-3 rounded border px-3 py-1.5" onClick={() => setRetry(retry + 1)}>
          Try again
        </button>
        <Link href="/account/signin" className="ml-4 text-red-600 underline">Sign in</Link>
      </div>
    );
  }

  const courseQuizzes = result.quizzes.filter((quiz) => quiz.course === cid && (!student || quiz.published));
  const visibleQuizzes = sortQuizzes(courseQuizzes.filter((quiz) =>
    quiz.title.toLowerCase().includes(search.trim().toLowerCase()),
  ), sort);

  return (
    <section id="wd-quizzes" aria-labelledby="wd-quizzes-heading">
      <h2 id="wd-quizzes-heading" className="mb-4 text-2xl font-semibold">Quizzes</h2>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative">
          <FaSearch aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-500" />
          <label htmlFor="wd-search-quiz" className="sr-only">Search quizzes</label>
          <input id="wd-search-quiz" type="search" placeholder="Search for Quiz"
            value={search} onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded border py-1.5 pr-3 pl-9 text-sm sm:w-64" />
        </div>
        <label htmlFor="wd-sort-quizzes" className="text-sm">Sort by</label>
        <select id="wd-sort-quizzes" value={sort} onChange={(event) => setSort(event.target.value as QuizSort)}
          className="rounded border px-3 py-1.5 text-sm">
          <option value="name">Name</option>
          <option value="due">Due date</option>
          <option value="available">Available date</option>
        </select>
        {!student && <button type="button" id="wd-add-quiz" disabled={busy}
          className="rounded bg-red-600 px-4 py-1.5 text-white disabled:opacity-50 sm:ml-auto"
          onClick={() => manageQuiz("create")}>{busy ? "Working…" : "+ Quiz"}</button>}
      </div>
      {action.key === requestKey && action.error && <p role="alert" className="mb-4 text-red-700">{action.error}</p>}
      {deleteTarget?.key === requestKey && (
        <div role="alertdialog" aria-labelledby="wd-delete-quiz-title" aria-describedby="wd-delete-quiz-description"
          className="mb-4 rounded border border-red-200 bg-red-50 p-4">
          <h3 id="wd-delete-quiz-title" className="font-semibold">Delete {deleteTarget.quiz.title}?</h3>
          <p id="wd-delete-quiz-description" className="mt-1 text-sm">This removes the quiz. This action cannot be undone.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={busy} onClick={() => setDeleteTarget(null)}
              className="rounded border bg-white px-3 py-1.5 disabled:opacity-50">Cancel</button>
            <button type="button" disabled={busy} onClick={() => manageQuiz("delete", deleteTarget.quiz)}
              className="rounded bg-red-600 px-3 py-1.5 text-white disabled:opacity-50">Delete Quiz</button>
          </div>
        </div>
      )}
      {courseQuizzes.length === 0 ? (
        <div className="rounded border p-4">
          <p>{student ? "No published quizzes for this course." : "No quizzes for this course."}</p>
          {!student && <p className="mt-1 text-sm">Click + Quiz to add your first quiz.</p>}
        </div>
      ) : visibleQuizzes.length === 0 ? (
        <p className="rounded border p-4">No quizzes match your search.</p>
      ) : (
        <div className="rounded border">
          <h3 className="border-b bg-neutral-100 p-3 font-semibold">Assignment Quizzes</h3>
          <ul id="wd-quiz-list" className="m-0 list-none p-0">
            {visibleQuizzes.map((quiz) => <QuizRow key={quiz._id} quiz={quiz} student={student} now={now} cid={cid}
              busy={busy} onPublish={student ? undefined : (item) => manageQuiz("publish", item)}
              onDelete={student ? undefined : (item) => setDeleteTarget({ key: requestKey, quiz: item })}
              onSort={student ? undefined : setSort} />)}
          </ul>
        </div>
      )}
    </section>
  );
}
