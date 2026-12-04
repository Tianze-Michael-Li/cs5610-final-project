import axios from "axios";
import type { QuizDetails, QuizDraft, QuizListItem, QuizQuestion } from "./types";

const http = axios.create({ withCredentials: true, timeout: 10000 });
const HTTP_SERVER = process.env.NEXT_PUBLIC_HTTP_SERVER || "http://localhost:4000";
const quizUrl = (id: string) => `${HTTP_SERVER}/api/quizzes/${encodeURIComponent(id)}`;

function readQuiz(data: QuizDetails) {
  if (!data || typeof data._id !== "string" || typeof data.course !== "string" ||
      typeof data.title !== "string" || typeof data.published !== "boolean" ||
      !Number.isFinite(data.points) || !Number.isFinite(data.questionCount)) {
    throw new Error("Invalid quiz response");
  }
  return data;
}

export async function findQuizzesForCourse(courseId: string, signal?: AbortSignal) {
  const response = await http.get<QuizListItem[]>(
    `${HTTP_SERVER}/api/courses/${encodeURIComponent(courseId)}/quizzes`,
    { signal },
  );
  if (!Array.isArray(response.data)) {
    throw new Error("Expected a list of quizzes");
  }
  return response.data;
}

export async function findQuizById(id: string, signal?: AbortSignal) {
  const { data } = await http.get<QuizDetails>(quizUrl(id), { signal });
  return readQuiz(data);
}

export async function findQuestionsForQuiz(id: string, signal?: AbortSignal) {
  const { data } = await http.get<QuizQuestion[]>(`${quizUrl(id)}/questions`, { signal });
  if (!Array.isArray(data) || data.some((question) =>
    !question || typeof question._id !== "string" || typeof question.title !== "string" ||
    typeof question.question !== "string" || !Number.isFinite(question.points) || question.points < 0 ||
    !["MULTIPLE_CHOICE", "TRUE_FALSE", "FILL_IN_THE_BLANK"].includes(question.type) ||
    (question.type === "MULTIPLE_CHOICE" && (!Array.isArray(question.choices) ||
      question.choices.some((choice) => !choice || typeof choice._id !== "string" || typeof choice.text !== "string") ||
      typeof question.correctChoiceId !== "string")) ||
    (question.type === "TRUE_FALSE" && typeof question.correctAnswer !== "boolean") ||
    (question.type === "FILL_IN_THE_BLANK" && (!Array.isArray(question.answers) || question.answers.some((answer) => typeof answer !== "string")))
  )) throw new Error("Invalid question response");
  return data;
}

export async function createQuiz(courseId: string) {
  const { data } = await http.post<QuizDetails>(
    `${HTTP_SERVER}/api/courses/${encodeURIComponent(courseId)}/quizzes`,
    { title: "New Quiz" },
  );
  return readQuiz(data);
}

export async function updateQuiz(id: string, changes: Partial<QuizDraft> & {
  published?: boolean;
  questions?: QuizQuestion[];
}) {
  const body = { ...changes };
  if (changes.questions) {
    // Draft IDs keep new cards stable in the editor; the server assigns saved IDs.
    const questions = changes.questions.map(({ _id, ...question }) =>
      _id.startsWith("draft-") ? question : { _id, ...question },
    );
    const { data } = await http.put<QuizDetails>(quizUrl(id), { ...body, questions });
    return readQuiz(data);
  }
  const { data } = await http.put<QuizDetails>(quizUrl(id), body);
  return readQuiz(data);
}

export async function deleteQuiz(id: string) {
  await http.delete(quizUrl(id));
}

export function quizRequestError(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) return "Your session has ended. Sign in again.";
    if (error.response?.status === 403) return "You do not have permission to access this quiz.";
    if (error.response?.status === 404) return "This quiz could not be found. Return to Quizzes or try again.";
    if (error.response?.status === 400 && typeof error.response.data?.message === "string") {
      return error.response.data.message;
    }
  }
  return fallback;
}

export function quizLoadError(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) {
      return "Your session has ended. Sign in again to view quizzes.";
    }
    if (error.response?.status === 403) {
      return "You do not have permission to view quizzes for this course.";
    }
  }
  return "Unable to load quizzes. Please try again.";
}
