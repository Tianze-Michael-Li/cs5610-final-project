import type { Request, RequestHandler } from "express";
import UsersDao from "./Users/dao";
import type { User } from "./Users/schema";
import Course from "./Courses/model";
import Enrollment from "./Enrollments/model";
import { HttpError } from "./http";

declare module "express-session" {
  interface SessionData { userId: string; }
}
declare global {
  namespace Express {
    interface Locals { currentUser: User; }
  }
}
export const requireSignin: RequestHandler = async (req, res, next) => {
  const user = req.session.userId ? await UsersDao().findUserById(req.session.userId) : null;
  if (!user) throw new HttpError(401, "Sign in to continue.");
  res.locals.currentUser = user;
  next();
};
export function requireFaculty(user: User) {
  if (user.role !== "FACULTY") throw new HttpError(403, "Faculty access required.");
}
export async function requireCourseAccess(user: User, courseId: string, editing = false) {
  const course = await Course.findById(courseId);
  if (!course) throw new HttpError(404, "Course not found.");
  if (user.role === "FACULTY" && course.owner === user._id) return course;
  if (!editing && user.role === "STUDENT" && await Enrollment.exists({ user: user._id, course: courseId })) return course;
  throw new HttpError(403, "You do not have access to this course.");
}
export async function startSession(req: Request, userId: string) {
  await new Promise<void>((resolve, reject) => req.session.regenerate((error) => error ? reject(error) : resolve()));
  req.session.userId = userId;
  await new Promise<void>((resolve, reject) => req.session.save((error) => error ? reject(error) : resolve()));
}
