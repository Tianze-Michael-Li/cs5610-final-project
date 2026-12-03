"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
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
  const { currentUser } = useAccountContext();
  const userId = currentUser?._id ?? "";
  const role = currentUser?.role ?? "";
  const student = role === "STUDENT";
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<QuizSort>("name");
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [result, setResult] = useState<QuizResult>({ key: "", quizzes: [], error: "" });
  const requestKey = `${cid}:${userId}:${role}:${retry}`;

  useEffect(() => {
    if (!userId || (role !== "FACULTY" && role !== "STUDENT")) return;
    const controller = new AbortController();
    client.findQuizzesForCourse(cid, controller.signal).then((quizzes) => {
      if (!controller.signal.aborted) {
        setResult({ key: requestKey, quizzes, error: "" });
      }
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setResult({ key: requestKey, quizzes: [], error: client.quizLoadError(error) });
      }
    });
    return () => controller.abort();
  }, [cid, userId, role, requestKey]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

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
      </div>
      {courseQuizzes.length === 0 ? (
        <p className="rounded border p-4">{student ? "No published quizzes for this course." : "No quizzes for this course."}</p>
      ) : visibleQuizzes.length === 0 ? (
        <p className="rounded border p-4">No quizzes match your search.</p>
      ) : (
        <div className="overflow-hidden rounded border">
          <h3 className="border-b bg-neutral-100 p-3 font-semibold">Assignment Quizzes</h3>
          <ul id="wd-quiz-list" className="m-0 list-none p-0">
            {visibleQuizzes.map((quiz) => <QuizRow key={quiz._id} quiz={quiz} student={student} now={now} />)}
          </ul>
        </div>
      )}
    </section>
  );
}
