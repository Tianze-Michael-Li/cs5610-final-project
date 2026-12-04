import type { Express } from "express";
import CoursesDao from "./dao";
import { requireSignin, requireFaculty, requireCourseAccess } from "../auth";
import { pickFields } from "../http";
const fields = ["name", "number", "startDate", "endDate", "department", "credits", "description", "image"];

export default function CourseRoutes(app: Express) {
  const dao = CoursesDao();
  app.get("/api/courses", requireSignin, async (_req, res) => res.json(await dao.findAllCourses()));
  app.get("/api/users/current/courses", requireSignin, async (_req, res) => {
    const user = res.locals.currentUser;
    res.json(user.role === "FACULTY" ? await dao.findCoursesForFaculty(user._id) : await dao.findCoursesForEnrolledUser(user._id));
  });
  app.post("/api/users/current/courses", requireSignin, async (req, res) => {
    requireFaculty(res.locals.currentUser);
    res.status(201).json(await dao.createCourse(pickFields(req.body ?? {}, fields), res.locals.currentUser._id));
  });
  app.put("/api/courses/:id", requireSignin, async (req, res) => {
    const course = await requireCourseAccess(res.locals.currentUser, String(req.params.id), true);
    res.json(await dao.updateCourse(course._id, pickFields(req.body ?? {}, fields)));
  });
  app.delete("/api/courses/:id", requireSignin, async (req, res) => {
    const course = await requireCourseAccess(res.locals.currentUser, String(req.params.id), true);
    await dao.deleteCourse(course._id);
    res.sendStatus(204);
  });
}
