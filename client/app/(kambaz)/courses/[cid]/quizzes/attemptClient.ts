import axios from "axios";
import type { AttemptAnswers, AttemptQuestion, AttemptResult } from "./attemptTypes";

const http = axios.create({
  baseURL: process.env.NEXT_PUBLIC_HTTP_SERVER || "http://localhost:4000",
  withCredentials: true,
  timeout: 10000,
});

export type ActiveAttempt = {
  _id: string;
  questions: AttemptQuestion[];
  oneQuestionAtATime: boolean;
  lockQuestionsAfterAnswering: boolean;
  expiresAt: string | null;
};

export type AttemptStatus = {
  attemptsUsed: number;
  attemptLimit: number;
  canStart: boolean;
  reason: string | null;
  requiresAccessCode: boolean;
  latest: AttemptResult | null;
  active: ActiveAttempt | null;
};

function attemptsUrl(qid: string) {
  return `/api/quizzes/${encodeURIComponent(qid)}/attempts`;
}

function validQuestion(question: AttemptQuestion) {
  return question && typeof question._id === "string" && typeof question.title === "string"
    && typeof question.question === "string" && Number.isFinite(question.points)
    && ["TRUE_FALSE", "MULTIPLE_CHOICE", "FILL_IN_THE_BLANK"].includes(question.type)
    && (question.type !== "MULTIPLE_CHOICE" || (Array.isArray(question.choices)
      && question.choices.every((choice) => choice && typeof choice._id === "string" && typeof choice.text === "string")));
}

function validActive(attempt: ActiveAttempt) {
  return attempt && typeof attempt._id === "string"
    && typeof attempt.oneQuestionAtATime === "boolean" && typeof attempt.lockQuestionsAfterAnswering === "boolean"
    && (attempt.expiresAt === null || Number.isFinite(Date.parse(attempt.expiresAt)))
    && Array.isArray(attempt.questions) && attempt.questions.every(validQuestion);
}

function validResult(result: AttemptResult) {
  return result && Number.isFinite(result.score) && Number.isFinite(result.points)
    && Number.isFinite(Date.parse(result.submittedAt)) && Array.isArray(result.questions)
    && result.questions.every((row) => row && validQuestion(row.question) && typeof row.correct === "boolean"
      && (row.answer === null || typeof row.answer === "string" || typeof row.answer === "boolean")
      && (row.correctAnswer === undefined || typeof row.correctAnswer === "string" || typeof row.correctAnswer === "boolean"));
}

export async function readAttemptStatus(qid: string, signal?: AbortSignal) {
  const { data } = await http.get<AttemptStatus>(`${attemptsUrl(qid)}/me`, { signal });
  if (!data || !Number.isInteger(data.attemptsUsed) || !Number.isInteger(data.attemptLimit)
      || data.attemptsUsed < 0 || data.attemptLimit < 1
      || typeof data.canStart !== "boolean" || typeof data.requiresAccessCode !== "boolean"
      || !(data.reason === null || typeof data.reason === "string")
      || (data.active !== null && !validActive(data.active)) || (data.latest !== null && !validResult(data.latest))) {
    throw new Error("Invalid attempt status.");
  }
  return data;
}

export async function startAttempt(qid: string, accessCode?: string) {
  const body = accessCode === undefined ? {} : { accessCode };
  const { data } = await http.post<ActiveAttempt>(attemptsUrl(qid), body);
  if (!validActive(data)) throw new Error("Invalid attempt.");
  return data;
}

export async function submitAttempt(qid: string, aid: string, answers: AttemptAnswers) {
  const { data } = await http.put<AttemptResult>(
    `${attemptsUrl(qid)}/${encodeURIComponent(aid)}/submit`, { answers },
  );
  if (!validResult(data)) throw new Error("Invalid quiz result.");
  return data;
}

export function attemptError(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) return "Your session has ended. Sign in again.";
    const message = error.response?.data?.message;
    if ([400, 403, 409, 410].includes(error.response?.status ?? 0) && typeof message === "string" && message.trim()) {
      return message;
    }
  }
  return fallback;
}
