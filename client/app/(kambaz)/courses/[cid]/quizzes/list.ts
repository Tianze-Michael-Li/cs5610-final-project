import type { QuizListItem, QuizSort } from "./types";

function dateValue(value: string | null) {
  if (!value) return Number.POSITIVE_INFINITY;
  const date = Date.parse(value);
  return Number.isNaN(date) ? Number.POSITIVE_INFINITY : date;
}

export function sortQuizzes(quizzes: QuizListItem[], sort: QuizSort) {
  return [...quizzes].sort((first, second) => {
    if (sort !== "name") {
      const firstDate = dateValue(sort === "due" ? first.dueAt : first.availableAt);
      const secondDate = dateValue(sort === "due" ? second.dueAt : second.availableAt);
      if (firstDate < secondDate) return -1;
      if (firstDate > secondDate) return 1;
    }
    return first.title.localeCompare(second.title) || first._id.localeCompare(second._id);
  });
}

export function formatQuizDate(value: string | null) {
  if (!value || Number.isNaN(Date.parse(value))) return "No date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function quizAvailability(quiz: QuizListItem, now = Date.now()) {
  if (!quiz.published) return "Unpublished";
  if (now >= dateValue(quiz.availableUntil)) return "Closed";
  if (quiz.availableAt && now < dateValue(quiz.availableAt)) {
    return `Not available until ${formatQuizDate(quiz.availableAt)}`;
  }
  return "Available";
}
