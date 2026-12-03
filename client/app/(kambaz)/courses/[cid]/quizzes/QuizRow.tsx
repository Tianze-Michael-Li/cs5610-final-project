import { FaBan, FaCheckCircle, FaRegFileAlt } from "react-icons/fa";
import { formatQuizDate, quizAvailability } from "./list";
import type { QuizListItem } from "./types";

export default function QuizRow({ quiz, student, now }: {
  quiz: QuizListItem;
  student: boolean;
  now: number;
}) {
  return (
    <li className="flex items-start gap-3 border-b border-l-4 border-l-green-700 p-4 last:border-b-0">
      <FaRegFileAlt aria-hidden="true" className="mt-1 shrink-0 text-green-700" />
      <div className="min-w-0 flex-1">
        <h3 className="break-words font-semibold">{quiz.title}</h3>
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
      {quiz.published
        ? <FaCheckCircle className="mt-1 shrink-0 text-green-700" aria-label="Published" />
        : <FaBan className="mt-1 shrink-0 text-neutral-500" aria-label="Unpublished" />}
    </li>
  );
}
