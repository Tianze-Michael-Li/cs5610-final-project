import { expect, test, vi } from "vitest";
import { readAttemptStatus, startAttempt, submitAttempt } from "@/app/(kambaz)/courses/[cid]/quizzes/attemptClient";

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }));
vi.mock("axios", () => ({ default: { create: () => http } }));
const status = {
  attemptsUsed: 0, attemptLimit: 1, canStart: true, reason: null,
  requiresAccessCode: true, latest: null, active: null,
};

test("the session identifies the student and the submit request sends only their answers", async () => {
  const signal = new AbortController().signal;
  http.get.mockResolvedValueOnce({ data: status });
  await readAttemptStatus("quiz/1", signal);
  expect(http.get).toHaveBeenCalledWith("/api/quizzes/quiz%2F1/attempts/me", { signal });
  http.post.mockResolvedValueOnce({ data: {
    _id: "attempt/1", questions: [], expiresAt: null, oneQuestionAtATime: false, lockQuestionsAfterAnswering: false,
  } });
  await startAttempt("quiz/1", "class");
  expect(http.post).toHaveBeenCalledWith("/api/quizzes/quiz%2F1/attempts", { accessCode: "class" });
  const result = { score: 0, points: 5, submittedAt: "2026-12-05T12:00:00Z", questions: [] };
  http.put.mockResolvedValueOnce({ data: result });
  await expect(submitAttempt("quiz/1", "attempt/1", { q1: false })).resolves.toEqual(result);
  expect(http.put).toHaveBeenCalledWith("/api/quizzes/quiz%2F1/attempts/attempt%2F1/submit", { answers: { q1: false } });
});

test("rejects incomplete status or malformed personal results before rendering them", async () => {
  http.get.mockResolvedValueOnce({ data: "<html>Not found</html>" });
  await expect(readAttemptStatus("quiz-1")).rejects.toThrow("Invalid attempt status");
  http.get.mockResolvedValueOnce({ data: { ...status, latest: {
    score: 0, points: 2, submittedAt: "2026-12-05T12:00:00Z", questions: [{ question: null }],
  } } });
  await expect(readAttemptStatus("quiz-1")).rejects.toThrow("Invalid attempt status");
});
