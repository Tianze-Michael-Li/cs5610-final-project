import { HttpError } from "../http";
import type { Quiz } from "../Quizzes/schema";
import { objectBody } from "../Quizzes/validation";

export type GradingQuestion = Pick<Quiz["questions"][number],
  "_id" | "title" | "question" | "type" | "points" | "correctChoiceId" | "correctAnswer" | "answers"> & {
    choices?: { _id: string; text: string }[] | null;
  };
export type Answers = Record<string, string | boolean>;

export function studentQuestion(question: GradingQuestion) {
  const { _id, title, type, points } = question;
  return {
    _id, title, type, points, question: question.question,
    ...(type === "MULTIPLE_CHOICE" ? {
      choices: question.choices!.map(({ _id, text }) => ({ _id, text })),
    } : {}),
  };
}

export function parseAnswers(value: unknown, questions: GradingQuestion[]): Answers {
  const entries = Object.entries(objectBody(value));
  for (const [id, answer] of entries) {
    const question = questions.find((item) => item._id === id);
    if (!question) throw new HttpError(400, "Answer IDs must belong to this attempt.");
    if (question.type === "TRUE_FALSE" ? typeof answer !== "boolean" : typeof answer !== "string") {
      throw new HttpError(400, "An answer has the wrong type.");
    }
    if (question.type === "MULTIPLE_CHOICE" && !question.choices!.some((choice) => choice._id === answer)) {
      throw new HttpError(400, "Choose an option from this question.");
    }
  }
  return Object.fromEntries(entries) as Answers;
}

export function gradeAnswers(questions: GradingQuestion[], answers: Answers, reveal = false) {
  const rows = questions.map((question) => {
    const answer = Object.hasOwn(answers, question._id) ? answers[question._id] : null;
    const correct = question.type === "MULTIPLE_CHOICE" ? answer === question.correctChoiceId
      : question.type === "TRUE_FALSE" ? answer === question.correctAnswer
      : typeof answer === "string" && question.answers!.some((key) => key.trim().toLowerCase() === answer.trim().toLowerCase());
    const correctAnswer = question.type === "MULTIPLE_CHOICE" ? question.correctChoiceId
      : question.type === "TRUE_FALSE" ? question.correctAnswer : question.answers![0];
    return { question: studentQuestion(question), answer, correct,
      ...(reveal ? { correctAnswer } : {}) };
  });
  return {
    questions: rows,
    score: rows.reduce((sum, row) => sum + (row.correct ? row.question.points : 0), 0),
    points: rows.reduce((sum, row) => sum + row.question.points, 0),
  };
}

export function revealAnswers(quiz: Quiz, now: Date) {
  if (quiz.showCorrectAnswers === "AFTER_SUBMISSION") return true;
  const date = quiz.showCorrectAnswers === "AT_DATE" ? quiz.showCorrectAnswersAt
    : quiz.showCorrectAnswers === "AFTER_DUE_DATE" ? quiz.dueAt : null;
  return Boolean(date && date <= now);
}
