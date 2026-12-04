"use client";

import { useState } from "react";
import Link from "next/link";
import { FaBan, FaCheckCircle, FaEllipsisV, FaRegFileAlt } from "react-icons/fa";
import { formatQuizDate, quizAvailability } from "./list";
import type { QuizListItem, QuizSort } from "./types";

export default function QuizRow({ quiz, student, now, cid, onPublish, onDelete, onSort, busy = false }: {
  quiz: QuizListItem;
  student: boolean;
  now: number;
  cid?: string;
  onPublish?: (quiz: QuizListItem) => void;
  onDelete?: (quiz: QuizListItem) => void;
  onSort?: (sort: QuizSort) => void;
  busy?: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const detailsUrl = `/courses/${encodeURIComponent(cid ?? quiz.course)}/quizzes/${encodeURIComponent(quiz._id)}`;
  const canManage = !student && onPublish && onDelete;
  const publishedIcon = quiz.published
    ? <FaCheckCircle aria-label="Published" className="text-green-700" />
    : <FaBan aria-label="Unpublished" className="text-neutral-500" />;

  return (
    <li className="flex items-start gap-3 border-b border-l-4 border-l-green-700 p-4 last:border-b-0">
      <FaRegFileAlt aria-hidden="true" className="mt-1 shrink-0 text-green-700" />
      <div className="min-w-0 flex-1">
        <h3 className="break-words font-semibold">
          <Link href={detailsUrl} className="text-neutral-900 hover:underline">{quiz.title}</Link>
        </h3>
        <p className="mt-1 text-sm text-neutral-700">
          <span className="font-medium">{quizAvailability(quiz, now)}</span>
          <span> | {quiz.dueAt ? `Due ${formatQuizDate(quiz.dueAt)}` : "No due date"}</span>
          <span> | {quiz.points} pts</span>
          <span> | {quiz.questionCount} {quiz.questionCount === 1 ? "question" : "questions"}</span>
        </p>
        {student && (
          <p className="mt-1 text-sm text-neutral-700">
            {quiz.latestAttempt
              ? `Last score: ${quiz.latestAttempt.score} / ${quiz.points}`
              : "Not taken"}
          </p>
        )}
      </div>
      {canManage ? (
        <div className="flex shrink-0 items-start gap-2">
          <button type="button" disabled={busy} onClick={() => onPublish?.(quiz)}
            aria-label={`${quiz.published ? "Unpublish" : "Publish"} ${quiz.title}`}
            className="rounded p-1.5 hover:bg-neutral-100 disabled:opacity-50">
            {publishedIcon}
          </button>
          <div className="relative">
            <button type="button" aria-label={`Options for ${quiz.title}`} aria-haspopup="menu"
              aria-expanded={menuOpen} disabled={busy}
              onClick={() => { setMenuOpen(!menuOpen); setSortOpen(false); }}
              onKeyDown={(event) => { if (event.key === "Escape") setMenuOpen(false); }}
              className="rounded p-1.5 hover:bg-neutral-100 disabled:opacity-50">
              <FaEllipsisV aria-hidden="true" />
            </button>
            {menuOpen && (
              <div role="menu" aria-label={`Actions for ${quiz.title}`}
                onKeyDown={(event) => { if (event.key === "Escape") setMenuOpen(false); }}
                className="absolute right-0 z-10 min-w-44 rounded border bg-white py-1 shadow-lg">
                <Link role="menuitem" href={detailsUrl} className="block px-4 py-2 text-sm text-neutral-900 hover:bg-neutral-100">
                  Edit
                </Link>
                <button role="menuitem" type="button" disabled={busy} className="block w-full px-4 py-2 text-left text-sm hover:bg-neutral-100 disabled:opacity-50"
                  onClick={() => { setMenuOpen(false); onDelete?.(quiz); }}>Delete</button>
                <button role="menuitem" type="button" disabled={busy} className="block w-full px-4 py-2 text-left text-sm hover:bg-neutral-100 disabled:opacity-50"
                  onClick={() => { setMenuOpen(false); onPublish?.(quiz); }}>{quiz.published ? "Unpublish" : "Publish"}</button>
                {onSort && <>
                  <button role="menuitem" type="button" aria-expanded={sortOpen}
                    className="block w-full px-4 py-2 text-left text-sm hover:bg-neutral-100"
                    onClick={() => setSortOpen(!sortOpen)}>Sort</button>
                  {sortOpen && (["name", "due", "available"] as QuizSort[]).map((sort) => (
                    <button key={sort} role="menuitem" type="button"
                      className="block w-full px-6 py-2 text-left text-sm hover:bg-neutral-100"
                      onClick={() => { onSort(sort); setMenuOpen(false); }}>
                      Sort by {sort === "name" ? "name" : sort === "due" ? "due date" : "available date"}
                    </button>
                  ))}
                </>}
              </div>
            )}
          </div>
        </div>
      ) : <span className="mt-1 shrink-0">{publishedIcon}</span>}
    </li>
  );
}
