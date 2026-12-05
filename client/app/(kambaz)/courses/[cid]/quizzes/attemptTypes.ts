import type { QuizQuestion } from "./types";

export type AttemptQuestion = {
  _id: string;
  type: QuizQuestion["type"];
  title: string;
  question: string;
  points: number;
  choices?: { _id: string; text: string }[];
};

export type AttemptAnswers = Record<string, string | boolean>;

export type AttemptResult = {
  score: number;
  points: number;
  submittedAt: string;
  questions: {
    question: AttemptQuestion;
    answer: string | boolean | null;
    correct: boolean;
    correctAnswer?: string | boolean;
  }[];
};
