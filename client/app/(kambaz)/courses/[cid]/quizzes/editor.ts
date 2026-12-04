import type { QuizDraft, QuizQuestion } from "./types";

export function createQuizDraft(quiz: Partial<QuizDraft> = {}): QuizDraft {
  return {
    title: quiz.title ?? "New Quiz",
    description: quiz.description ?? "",
    quizType: quiz.quizType ?? "GRADED_QUIZ",
    assignmentGroup: quiz.assignmentGroup ?? "QUIZZES",
    shuffleAnswers: quiz.shuffleAnswers ?? true,
    timeLimit: quiz.timeLimit === undefined ? 20 : quiz.timeLimit,
    multipleAttempts: quiz.multipleAttempts ?? false,
    attemptLimit: quiz.attemptLimit ?? 1,
    showCorrectAnswers: quiz.showCorrectAnswers ?? "NEVER",
    showCorrectAnswersAt: quiz.showCorrectAnswersAt ?? null,
    accessCode: quiz.accessCode ?? "",
    oneQuestionAtATime: quiz.oneQuestionAtATime ?? true,
    webcamRequired: quiz.webcamRequired ?? false,
    lockQuestionsAfterAnswering: quiz.lockQuestionsAfterAnswering ?? false,
    dueAt: quiz.dueAt ?? null,
    availableAt: quiz.availableAt ?? null,
    availableUntil: quiz.availableUntil ?? null,
  };
}

export function toLocalDateTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromLocalDateTime(value: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

export function totalPoints(questions: QuizQuestion[]) {
  return questions.reduce((total, question) => total + question.points, 0);
}

export function validateQuizDraft(quiz: QuizDraft) {
  if (!quiz.title.trim()) return "Enter a quiz title.";
  if (quiz.timeLimit !== null && (!Number.isInteger(quiz.timeLimit) || quiz.timeLimit < 1)) {
    return "Time limit must be a positive whole number of minutes.";
  }
  if (quiz.multipleAttempts && (!Number.isInteger(quiz.attemptLimit) || quiz.attemptLimit < 1)) {
    return "Number of attempts must be a positive whole number.";
  }
  const dates = [quiz.dueAt, quiz.availableAt, quiz.availableUntil, quiz.showCorrectAnswersAt];
  if (dates.some((date) => date !== null && Number.isNaN(Date.parse(date)))) return "Enter valid dates.";
  if (quiz.availableAt && quiz.availableUntil && Date.parse(quiz.availableAt) >= Date.parse(quiz.availableUntil)) {
    return "Until must be later than Available from.";
  }
  if (quiz.showCorrectAnswers === "AT_DATE" && !quiz.showCorrectAnswersAt) {
    return "Choose when to show correct answers.";
  }
  if (quiz.showCorrectAnswers === "AFTER_DUE_DATE" && !quiz.dueAt) {
    return "Set a due date before showing correct answers after the due date.";
  }
  return "";
}
