import type { Express } from "express";
import AssignmentsDao from "./dao";
import { requireSignin, requireCourseAccess } from "../auth";
import { HttpError, pickFields } from "../http";
const fields = [
  "title", "description", "points", "due", "available", "availableUntil", "group",
  "displayGradeAs", "submissionType", "textEntry", "websiteUrl", "mediaRecordings",
  "studentAnnotation", "fileUploads", "assignTo",
];
export default function AssignmentRoutes(app: Express) {
  const dao = AssignmentsDao();
  app.get("/api/courses/:cid/assignments", requireSignin, async (req, res) => {
    const course = await requireCourseAccess(res.locals.currentUser, String(req.params.cid));
    res.json(await dao.findAssignmentsForCourse(course._id));
  });
  app.post("/api/courses/:cid/assignments", requireSignin, async (req, res) => {
    const course = await requireCourseAccess(res.locals.currentUser, String(req.params.cid), true);
    res.status(201).json(await dao.createAssignment(course._id, pickFields(req.body ?? {}, fields)));
  });
  app.put("/api/assignments/:aid", requireSignin, async (req, res) => {
    const assignment = await dao.findAssignmentById(String(req.params.aid));
    if (!assignment) throw new HttpError(404, "Assignment not found.");
    await requireCourseAccess(res.locals.currentUser, assignment.course, true);
    res.json(await dao.updateAssignment(assignment._id, pickFields(req.body ?? {}, fields)));
  });
  app.delete("/api/assignments/:aid", requireSignin, async (req, res) => {
    const assignment = await dao.findAssignmentById(String(req.params.aid));
    if (!assignment) throw new HttpError(404, "Assignment not found.");
    await requireCourseAccess(res.locals.currentUser, assignment.course, true);
    await dao.deleteAssignment(assignment._id);
    res.sendStatus(204);
  });
}
