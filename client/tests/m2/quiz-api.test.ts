import { beforeEach, expect, test, vi } from "vitest";
import { createQuizDraft } from "@/app/(kambaz)/courses/[cid]/quizzes/editor";
import { findQuestionsForQuiz, updateQuiz } from "@/app/(kambaz)/courses/[cid]/quizzes/client";
import type { QuizQuestion } from "@/app/(kambaz)/courses/[cid]/quizzes/types";
import { makeQuiz } from "../helpers/fixtures";

const http = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() }));
vi.mock("axios", () => ({ default: { create: () => http, isAxiosError: () => false } }));
beforeEach(() => { vi.resetAllMocks(); http.put.mockResolvedValue({ data: makeQuiz() }); });

test("one aggregate save strips only temporary question IDs and leaves derived totals out of the request", async () => {
  const saved: QuizQuestion = { _id: "existing-question", title: "Saved", points: 2, question: "<p>True?</p>", type: "TRUE_FALSE", correctAnswer: true };
  const added: QuizQuestion = { ...saved, _id: "draft-local-id", title: "New" };
  await updateQuiz("quiz/1", { ...createQuizDraft(), questions: [saved, added], published: false });
  expect(http.put).toHaveBeenCalledTimes(1);
  const [url, body] = http.put.mock.calls[0];
  expect(url).toBe("http://api.test/api/quizzes/quiz%2F1");
  expect(body.questions[0]._id).toBe("existing-question");
  expect(body.questions[1]).not.toHaveProperty("_id");
  expect(body.questions[1].correctAnswer).toBe(true);
  expect(body).not.toHaveProperty("points"); expect(body).not.toHaveProperty("questionCount");
});

test("publish-only requests do not replace questions or other settings", async () => {
  await updateQuiz("quiz-1", { published: true });
  expect(http.put).toHaveBeenCalledWith("http://api.test/api/quizzes/quiz-1", { published: true });
});

test("an explicit empty question list is sent so deleting all questions can persist", async () => {
  await updateQuiz("quiz-1", { questions: [] });
  expect(http.put).toHaveBeenCalledWith("http://api.test/api/quizzes/quiz-1", { questions: [] });
});

test("malformed question payloads reject the load rather than crashing the editor", async () => {
  http.get.mockResolvedValueOnce({ data: [{ _id: "bad", type: "MULTIPLE_CHOICE", title: "Bad", points: 1, question: "text", choices: null }] });
  await expect(findQuestionsForQuiz("quiz-1")).rejects.toThrow("Invalid question response");
  http.get.mockResolvedValueOnce({ data: [{ _id: "bad", type: "UNKNOWN", title: "Bad", points: 1, question: "text" }] });
  await expect(findQuestionsForQuiz("quiz-1")).rejects.toThrow("Invalid question response");
});
