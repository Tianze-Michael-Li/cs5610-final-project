import type { AttemptAnswers, AttemptQuestion, AttemptResult } from "./attemptTypes";
import type { QuizDetails, QuizQuestion } from "./types";

type PreviewItem = { question: AttemptQuestion; answerKey: string | boolean | string[] };

export function preparePreview(questions: QuizQuestion[], shuffle: boolean): PreviewItem[] {
  return questions.map((item) => {
    const { _id, title, type, points, question } = item;
    const prompt = { _id, title, type, points, question };
    if (item.type === "MULTIPLE_CHOICE") {
      const choices = item.choices.map(({ _id, text }) => ({ _id, text }));
      if (shuffle) {
        for (let i = choices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [choices[i], choices[j]] = [choices[j], choices[i]];
        }
      }
      return { question: { ...prompt, choices }, answerKey: item.correctChoiceId };
    }
    return { question: prompt, answerKey: item.type === "TRUE_FALSE" ? item.correctAnswer : item.answers };
  });
}

export function gradePreview(items: PreviewItem[], answers: AttemptAnswers, quiz: QuizDetails): AttemptResult {
  const now = new Date();
  const revealAt = quiz.showCorrectAnswers === "AT_DATE" ? quiz.showCorrectAnswersAt : quiz.dueAt;
  const revealKey = quiz.showCorrectAnswers === "AFTER_SUBMISSION" ||
    ((quiz.showCorrectAnswers === "AT_DATE" || quiz.showCorrectAnswers === "AFTER_DUE_DATE") &&
      !!revealAt && Date.parse(revealAt) <= now.getTime());

  const questions = items.map(({ question, answerKey }) => {
    const answer = answers[question._id] ?? null;
    const correct = Array.isArray(answerKey)
      ? typeof answer === "string" && answerKey.some((key) => key.trim().toLowerCase() === answer.trim().toLowerCase())
      : answer === answerKey;
    return { question, answer, correct, ...(revealKey ? { correctAnswer: Array.isArray(answerKey) ? answerKey[0] : answerKey } : {}) };
  });
  return {
    questions, submittedAt: now.toISOString(),
    points: questions.reduce((sum, item) => sum + item.question.points, 0),
    score: questions.reduce((sum, item) => sum + (item.correct ? item.question.points : 0), 0),
  };
}
