import type { Express } from "express";
import QuizzesDao from "./dao";
import { requireSignin, requireCourseAccess } from "../auth";
export default function QuizRoutes(app: Express) {
  const dao = QuizzesDao();
  app.get("/api/courses/:cid/quizzes", requireSignin, async (req, res) => {
    const user = res.locals.currentUser;
    const course = await requireCourseAccess(user, String(req.params.cid));
    res.json(await dao.findQuizzesForCourse(course._id, user.role === "STUDENT" ? user._id : undefined));
  });
}
