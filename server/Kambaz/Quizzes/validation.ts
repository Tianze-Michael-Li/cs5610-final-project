import { randomUUID } from "node:crypto";
import sanitizeHtml from "sanitize-html";
import { HttpError } from "../http";
import type { Quiz } from "./schema";

export function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "Expected a JSON object.");
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, label: string, required = false) {
  if (typeof value !== "string" || (required && !value.trim())) {
    throw new HttpError(400, `Enter a valid ${label}.`);
  }
  return required ? value.trim() : value;
}

export function quizTitle(value: unknown) {
  return text(value, "quiz title", true);
}

function cleanHtml(value: unknown, label: string, required = false) {
  const html = sanitizeHtml(text(value, label), {
    allowedTags: ["p", "div", "br", "b", "strong", "i", "em", "u", "ul", "ol", "li", "blockquote", "h2", "h3"],
    allowedAttributes: {},
  });
  const content = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;|&#160;/g, " ").trim();
  if (required && !content) throw new HttpError(400, "Enter the question text.");
  return html;
}

function parseQuestions(value: unknown, current: Quiz["questions"]) {
  if (!Array.isArray(value)) throw new HttpError(400, "Questions must be an array.");
  const existingIds = new Set(current.map((question) => question._id));
  const usedIds = new Set<string>();
  return value.map((value) => {
    const item = objectBody(value);
    const _id = item._id === undefined ? randomUUID() : text(item._id, "question ID", true);
    if ((item._id !== undefined && !existingIds.has(_id)) || usedIds.has(_id)) {
      throw new HttpError(400, "Question IDs must be unique and belong to this quiz.");
    }
    usedIds.add(_id);
    if (typeof item.points !== "number" || !Number.isFinite(item.points) || item.points < 0) {
      throw new HttpError(400, "Question points must be zero or greater.");
    }
    const common = {
      _id, title: text(item.title, "question title", true), points: item.points,
      question: cleanHtml(item.question, "question text", true),
    };
    if (item.type === "MULTIPLE_CHOICE") {
      if (!Array.isArray(item.choices) || item.choices.length < 2) {
        throw new HttpError(400, "Enter at least two choices.");
      }
      const choices = item.choices.map((value) => {
        const choice = objectBody(value);
        return { _id: text(choice._id, "choice ID", true), text: text(choice.text, "choice text", true) };
      });
      const ids = new Set(choices.map((choice) => choice._id));
      if (ids.size !== choices.length || typeof item.correctChoiceId !== "string" || !ids.has(item.correctChoiceId)) {
        throw new HttpError(400, "Use unique choice IDs and select one correct choice.");
      }
      return { ...common, type: item.type, choices, correctChoiceId: item.correctChoiceId };
    }
    if (item.type === "TRUE_FALSE") {
      if (typeof item.correctAnswer !== "boolean") throw new HttpError(400, "Choose True or False.");
      return { ...common, type: item.type, correctAnswer: item.correctAnswer };
    }
    if (item.type === "FILL_IN_THE_BLANK") {
      if (!Array.isArray(item.answers) || item.answers.length === 0) {
        throw new HttpError(400, "Enter at least one accepted answer.");
      }
      return { ...common, type: item.type, answers: item.answers.map((answer) => text(answer, "accepted answer", true)) };
    }
    throw new HttpError(400, "Choose a supported question type.");
  });
}

export function quizChanges(value: unknown, current: Quiz) {
  const body = objectBody(value);
  const changes: Record<string, unknown> = {};
  if (Object.hasOwn(body, "title")) changes.title = quizTitle(body.title);
  if (Object.hasOwn(body, "description")) changes.description = cleanHtml(body.description, "description");
  if (Object.hasOwn(body, "accessCode")) changes.accessCode = text(body.accessCode, "access code");
  for (const field of ["published", "shuffleAnswers", "multipleAttempts", "oneQuestionAtATime", "webcamRequired", "lockQuestionsAfterAnswering"] as const) {
    if (!Object.hasOwn(body, field)) continue;
    if (typeof body[field] !== "boolean") throw new HttpError(400, `${field} must be true or false.`);
    changes[field] = body[field];
  }
  const options = {
    quizType: ["GRADED_QUIZ", "PRACTICE_QUIZ", "GRADED_SURVEY", "UNGRADED_SURVEY"],
    assignmentGroup: ["QUIZZES", "EXAMS", "ASSIGNMENTS", "PROJECT"],
    showCorrectAnswers: ["NEVER", "AFTER_SUBMISSION", "AFTER_DUE_DATE", "AT_DATE"],
  };
  for (const [field, allowed] of Object.entries(options)) {
    if (!Object.hasOwn(body, field)) continue;
    if (typeof body[field] !== "string" || !allowed.includes(body[field])) throw new HttpError(400, `Invalid ${field}.`);
    changes[field] = body[field];
  }
  for (const field of ["timeLimit", "attemptLimit"] as const) {
    if (!Object.hasOwn(body, field)) continue;
    const number = body[field];
    if (field === "timeLimit" && number === null) { changes.timeLimit = null; continue; }
    if (typeof number !== "number" || !Number.isInteger(number) || number < 1) {
      throw new HttpError(400, `${field} must be a positive whole number.`);
    }
    changes[field] = number;
  }
  for (const field of ["dueAt", "availableAt", "availableUntil", "showCorrectAnswersAt"] as const) {
    if (!Object.hasOwn(body, field)) continue;
    const date = body[field];
    if (date === null) { changes[field] = null; continue; }
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}T.+(?:Z|[+-]\d{2}:\d{2})$/.test(date) || !Number.isFinite(Date.parse(date))) {
      throw new HttpError(400, `${field} must be an ISO timestamp with a timezone, or null.`);
    }
    changes[field] = new Date(date);
  }
  const next = { ...current, ...changes };
  if (next.availableAt && next.availableUntil && next.availableAt >= next.availableUntil) {
    throw new HttpError(400, "Until must be later than Available from.");
  }
  if (next.showCorrectAnswers === "AT_DATE" && !next.showCorrectAnswersAt) {
    throw new HttpError(400, "Choose when to show correct answers.");
  }
  if (next.showCorrectAnswers === "AFTER_DUE_DATE" && !next.dueAt) {
    throw new HttpError(400, "Set a due date before showing correct answers after the due date.");
  }
  if (!next.multipleAttempts && (Object.hasOwn(body, "multipleAttempts") || Object.hasOwn(body, "attemptLimit"))) {
    changes.attemptLimit = 1;
  }
  if (next.showCorrectAnswers !== "AT_DATE" && (Object.hasOwn(body, "showCorrectAnswers") || Object.hasOwn(body, "showCorrectAnswersAt"))) {
    changes.showCorrectAnswersAt = null;
  }
  if (Object.hasOwn(body, "questions")) {
    const questions = parseQuestions(body.questions, current.questions);
    const points = questions.reduce((total, question) => total + question.points, 0);
    if (!Number.isFinite(points)) throw new HttpError(400, "The total quiz points must be finite.");
    changes.questions = questions;
    changes.points = points;
    changes.questionCount = questions.length;
  }
  return changes;
}
