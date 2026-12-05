import type { Express } from "express";
import QuizzesDao from "./dao";
import { requireSignin, requireCourseAccess } from "../auth";
import { HttpError } from "../http";
import { objectBody, quizChanges, quizTitle } from "./validation";
export default function QuizRoutes(app: Express) {
  const dao = QuizzesDao();
  const findQuiz = async (id: string) => {
    const quiz = await dao.findQuizById(id);
    if (!quiz) throw new HttpError(404, "Quiz not found.");
    return quiz;
  };
  app.get("/api/courses/:cid/quizzes", requireSignin, async (req, res) => {
    const user = res.locals.currentUser;
    const course = await requireCourseAccess(user, String(req.params.cid));
    res.json(await dao.findQuizzesForCourse(course._id, user.role === "STUDENT" ? user._id : undefined));
  });
  app.post("/api/courses/:cid/quizzes", requireSignin, async (req, res) => {
    const course = await requireCourseAccess(res.locals.currentUser, String(req.params.cid), true);
    const body = objectBody(req.body ?? {});
    const quiz = await dao.createQuiz(course._id, quizTitle(body.title === undefined ? "New Quiz" : body.title));
    res.status(201).json(await dao.details(quiz.toObject()));
  });
  app.get("/api/quizzes/:qid", requireSignin, async (req, res) => {
    const user = res.locals.currentUser;
    const quiz = await findQuiz(String(req.params.qid));
    await requireCourseAccess(user, quiz.course);
    if (user.role === "STUDENT" && !quiz.published) throw new HttpError(403, "This quiz is not published.");
    res.json(await dao.details(quiz.toObject(), user.role === "STUDENT" ? user._id : undefined));
  });
  app.get("/api/quizzes/:qid/questions", requireSignin, async (req, res) => {
    const quiz = await findQuiz(String(req.params.qid));
    await requireCourseAccess(res.locals.currentUser, quiz.course, true);
    res.json(quiz.questions);
  });
  app.put("/api/quizzes/:qid", requireSignin, async (req, res) => {
    const quiz = await findQuiz(String(req.params.qid));
    await requireCourseAccess(res.locals.currentUser, quiz.course, true);
    const changes = quizChanges(req.body, quiz.toObject());
    const saved = await dao.updateQuiz(quiz._id, changes);
    if (!saved) throw new HttpError(404, "Quiz not found.");
    res.json(await dao.details(saved.toObject()));
  });
  app.delete("/api/quizzes/:qid", requireSignin, async (req, res) => {
    const quiz = await findQuiz(String(req.params.qid));
    await requireCourseAccess(res.locals.currentUser, quiz.course, true);
    await dao.deleteQuiz(quiz._id);
    res.sendStatus(204);
  });
}
