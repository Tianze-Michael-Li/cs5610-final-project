import type { QuizQuestion } from "./types";

export function newQuestion(): QuizQuestion {
  const firstChoice = crypto.randomUUID();
  return {
    _id: `draft-${crypto.randomUUID()}`,
    title: "New Question",
    points: 1,
    question: "",
    type: "MULTIPLE_CHOICE",
    choices: [
      { _id: firstChoice, text: "" },
      { _id: crypto.randomUUID(), text: "" },
    ],
    correctChoiceId: firstChoice,
  };
}

export function changeQuestionType(question: QuizQuestion, type: QuizQuestion["type"]): QuizQuestion {
  const common = {
    _id: question._id,
    title: question.title,
    points: question.points,
    question: question.question,
  };
  if (type === question.type) return question;
  if (type === "TRUE_FALSE") return { ...common, type, correctAnswer: true };
  if (type === "FILL_IN_THE_BLANK") return { ...common, type, answers: [""] };
  const firstChoice = crypto.randomUUID();
  return {
    ...common,
    type,
    choices: [{ _id: firstChoice, text: "" }, { _id: crypto.randomUUID(), text: "" }],
    correctChoiceId: firstChoice,
  };
}

export function questionError(question: QuizQuestion): string {
  if (!question.title.trim()) return "Enter a question title.";
  if (!Number.isFinite(question.points) || question.points < 0) return "Question points must be zero or greater.";
  const body = question.question.replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;/g, " ").trim();
  if (!body) return "Enter the question text.";
  if (question.type === "MULTIPLE_CHOICE") {
    if (question.choices.length < 2 || question.choices.some((choice) => !choice.text.trim())) {
      return "Enter at least two nonempty choices.";
    }
    if (!question.choices.some((choice) => choice._id === question.correctChoiceId)) {
      return "Choose one correct answer.";
    }
  }
  if (question.type === "FILL_IN_THE_BLANK" &&
    (question.answers.length === 0 || question.answers.some((answer) => !answer.trim()))) {
    return "Enter at least one accepted answer and remove any empty answers.";
  }
  return "";
}
