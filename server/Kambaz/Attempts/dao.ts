import model from "./model";
import type { Attempt } from "./schema";
import type { Quiz } from "../Quizzes/schema";
import { HttpError } from "../http";
import { gradeAnswers, revealAnswers, studentQuestion, type Answers } from "./grading";

// The browser stops editing at expiresAt and needs time to send its final request.
export const submissionGraceMs = 5000;

export function attemptExpired(attempt: Attempt, now: Date) {
  return Boolean(attempt.expiresAt && now.getTime() > attempt.expiresAt.getTime() + submissionGraceMs);
}

export function activeResponse(attempt: Attempt) {
  return {
    _id: attempt._id, questions: attempt.questions!.map(studentQuestion),
    oneQuestionAtATime: attempt.oneQuestionAtATime,
    lockQuestionsAfterAnswering: attempt.lockQuestionsAfterAnswering,
    expiresAt: attempt.expiresAt,
  };
}

export function resultResponse(attempt: Attempt, quiz: Quiz, now: Date) {
  if (!attempt.questions || !attempt.submittedAt) return null;
  const result = gradeAnswers(attempt.questions, attempt.answers ?? {}, revealAnswers(quiz, now));
  return { ...result, score: attempt.score, points: attempt.points, submittedAt: attempt.submittedAt };
}

export function startRestriction(quiz: Quiz, attemptsUsed: number, now: Date) {
  if (quiz.availableAt && now < quiz.availableAt) return "This quiz is not available yet.";
  if (quiz.availableUntil && now >= quiz.availableUntil) return "This quiz is closed.";
  if (!quiz.questions.length) return "This quiz has no questions.";
  if (attemptsUsed >= (quiz.multipleAttempts ? quiz.attemptLimit : 1)) return "You have used all your attempts.";
  return null;
}

export default function AttemptsDao() {
  const findActive = (quiz: string, user: string) => model.findOne({ quiz, user, status: "IN_PROGRESS" }).lean();
  const findAttempt = (id: string, quiz: string, user: string) => model.findOne({ _id: id, quiz, user }).lean();
  const findLatest = (quiz: string, user: string) => model.findOne({ quiz, user, submittedAt: { $ne: null } })
    .sort({ submittedAt: -1, attemptNumber: -1, _id: -1 }).lean();
  const countAttempts = (quiz: string, user: string) => model.countDocuments({ quiz, user });

  const finishAttempt = async (attempt: Attempt, answers: Answers, now: Date) => {
    const { score } = gradeAnswers(attempt.questions!, answers);
    const saved = await model.findOneAndUpdate({ _id: attempt._id, status: "IN_PROGRESS" }, {
      $set: { status: "SUBMITTED", answers, score, submittedAt: now },
    }, { returnDocument: "after", runValidators: true }).lean();
    const result = saved ?? await findAttempt(attempt._id, attempt.quiz, attempt.user);
    if (!result) throw new HttpError(404, "Attempt not found.");
    return result;
  };

  const currentActive = async (quiz: string, user: string, now: Date) => {
    const active = await findActive(quiz, user);
    if (active && attemptExpired(active, now)) {
      await finishAttempt(active, {}, now);
      return null;
    }
    return active;
  };

  const createAttempt = async (quiz: Quiz, user: string, attemptsUsed: number, now: Date) => {
    const questions = structuredClone(quiz.questions);
    if (quiz.shuffleAnswers) {
      for (const question of questions) {
        const choices = question.choices;
        if (question.type !== "MULTIPLE_CHOICE" || !choices) continue;
        for (let i = choices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [choices[i], choices[j]] = [choices[j], choices[i]];
        }
      }
    }
    const timedEnd = quiz.timeLimit === null ? null : new Date(now.getTime() + quiz.timeLimit * 60000);
    const expiresAt = timedEnd && quiz.availableUntil
      ? new Date(Math.min(timedEnd.getTime(), quiz.availableUntil.getTime())) : timedEnd ?? quiz.availableUntil;
    try {
      const attempt = await model.create({
        quiz: quiz._id, course: quiz.course, user, status: "IN_PROGRESS", attemptNumber: attemptsUsed + 1,
        startedAt: now, expiresAt, questions, points: questions.reduce((sum, item) => sum + item.points, 0),
        oneQuestionAtATime: quiz.oneQuestionAtATime, lockQuestionsAfterAnswering: quiz.lockQuestionsAfterAnswering,
      });
      return { attempt: attempt.toObject(), created: true };
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const active = await currentActive(quiz._id, user, new Date());
      if (active) return { attempt: active, created: false };
      throw new HttpError(409, "Your attempt status changed. Refresh before starting again.");
    }
  };

  return { findAttempt, findLatest, countAttempts, finishAttempt, currentActive, createAttempt };
}
