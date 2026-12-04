import type { Express, RequestHandler } from "express";
import Course from "../Courses/model";
import EnrollmentsDao from "./dao";
import { requireSignin } from "../auth";
import { HttpError } from "../http";

export default function EnrollmentRoutes(app: Express) {
  const dao = EnrollmentsDao();
  const checkStudentAndCourse: RequestHandler = async (req, res, next) => {
    if (res.locals.currentUser.role !== "STUDENT") throw new HttpError(403, "Only students can enroll.");
    if (!await Course.exists({ _id: req.params.cid })) throw new HttpError(404, "Course not found.");
    next();
  };
  app.post("/api/users/current/courses/:cid", requireSignin, checkStudentAndCourse, async (req, res) => {
    await dao.enrollUserInCourse(res.locals.currentUser._id, String(req.params.cid));
    res.sendStatus(204);
  });
  app.delete("/api/users/current/courses/:cid", requireSignin, checkStudentAndCourse, async (req, res) => {
    await dao.unenrollUserFromCourse(res.locals.currentUser._id, String(req.params.cid));
    res.sendStatus(204);
  });
}
