import type { Express } from "express";
import type { User } from "../Users/schema";
import Quiz from "../Quizzes/model";
import { objectBody } from "../Quizzes/validation";
import { requireSignin, requireCourseAccess } from "../auth";
import { HttpError } from "../http";
import { parseAnswers } from "./grading";
import AttemptsDao, { activeResponse, attemptExpired, resultResponse, startRestriction } from "./dao";

export default function AttemptRoutes(app: Express) {
  const dao = AttemptsDao();
  const studentQuiz = async (user: User, id: string) => {
    if (user.role !== "STUDENT") throw new HttpError(403, "Only students can take a graded attempt.");
    const quiz = await Quiz.findById(id).lean();
    if (!quiz) throw new HttpError(404, "Quiz not found.");
    await requireCourseAccess(user, quiz.course);
    if (!quiz.published) throw new HttpError(403, "This quiz is not published.");
    return quiz;
  };

  app.get("/api/quizzes/:qid/attempts/me", requireSignin, async (req, res) => {
    const user = res.locals.currentUser;
    const quiz = await studentQuiz(user, String(req.params.qid));
    const now = new Date();
    const active = await dao.currentActive(quiz._id, user._id, now);
    const [attemptsUsed, latest] = await Promise.all([
      dao.countAttempts(quiz._id, user._id), dao.findLatest(quiz._id, user._id),
    ]);
    const reason = active ? "An attempt is already in progress." : startRestriction(quiz, attemptsUsed, now);
    res.json({
      attemptsUsed, attemptLimit: quiz.multipleAttempts ? quiz.attemptLimit : 1,
      canStart: !reason, reason, requiresAccessCode: Boolean(quiz.accessCode),
      active: active ? activeResponse(active) : null,
      latest: latest ? resultResponse(latest, quiz, now) : null,
    });
  });

  app.post("/api/quizzes/:qid/attempts", requireSignin, async (req, res) => {
    const user = res.locals.currentUser;
    const quiz = await studentQuiz(user, String(req.params.qid));
    const body = objectBody(req.body ?? {});
    const now = new Date();
    const attemptsUsed = await dao.countAttempts(quiz._id, user._id);
    const active = await dao.currentActive(quiz._id, user._id, now);
    if (active) { res.json(activeResponse(active)); return; }
    const restriction = startRestriction(quiz, attemptsUsed, now);
    if (restriction) throw new HttpError(409, restriction);
    if (body.accessCode !== undefined && typeof body.accessCode !== "string") {
      throw new HttpError(400, "Access code must be text.");
    }
    if (quiz.accessCode && body.accessCode !== quiz.accessCode) throw new HttpError(403, "Incorrect access code.");
    const { attempt, created } = await dao.createAttempt(quiz, user._id, attemptsUsed, now);
    res.status(created ? 201 : 200).json(activeResponse(attempt));
  });

  app.put("/api/quizzes/:qid/attempts/:aid/submit", requireSignin, async (req, res) => {
    const user = res.locals.currentUser;
    const quiz = await studentQuiz(user, String(req.params.qid));
    const attempt = await dao.findAttempt(String(req.params.aid), quiz._id, user._id);
    if (!attempt) throw new HttpError(404, "Attempt not found.");
    const now = new Date();
    if (attempt.submittedAt) {
      const latest = await dao.findLatest(quiz._id, user._id);
      if (latest?._id !== attempt._id) throw new HttpError(409, "A newer result is available. Refresh your attempt status.");
      const result = resultResponse(attempt, quiz, now);
      if (!result) throw new HttpError(409, "This older attempt only has a score and date.");
      res.json(result);
      return;
    }
    if (attemptExpired(attempt, now)) {
      await dao.finishAttempt(attempt, {}, now);
      throw new HttpError(410, "This attempt expired. Its result has been saved.");
    }
    const answers = parseAnswers(objectBody(req.body).answers, attempt.questions!);
    const saved = await dao.finishAttempt(attempt, answers, now);
    res.json(resultResponse(saved, quiz, now));
  });
}
