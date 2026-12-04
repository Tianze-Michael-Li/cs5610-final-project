import type { Express } from "express";
import ModulesDao from "./dao";
import { requireSignin, requireCourseAccess } from "../auth";
import { HttpError, pickFields } from "../http";
const fields = ["name", "description", "lessons"];

export default function ModuleRoutes(app: Express) {
  const dao = ModulesDao();
  app.get("/api/courses/:cid/modules", requireSignin, async (req, res) => {
    const course = await requireCourseAccess(res.locals.currentUser, String(req.params.cid));
    res.json(await dao.findModulesForCourse(course._id));
  });
  app.post("/api/courses/:cid/modules", requireSignin, async (req, res) => {
    const course = await requireCourseAccess(res.locals.currentUser, String(req.params.cid), true);
    res.status(201).json(await dao.createModule(course._id, pickFields(req.body ?? {}, fields)));
  });
  app.put("/api/modules/:mid", requireSignin, async (req, res) => {
    const module = await dao.findModuleById(String(req.params.mid));
    if (!module) throw new HttpError(404, "Module not found.");
    await requireCourseAccess(res.locals.currentUser, module.course, true);
    res.json(await dao.updateModule(module._id, pickFields(req.body ?? {}, fields)));
  });
  app.delete("/api/modules/:mid", requireSignin, async (req, res) => {
    const module = await dao.findModuleById(String(req.params.mid));
    if (!module) throw new HttpError(404, "Module not found.");
    await requireCourseAccess(res.locals.currentUser, module.course, true);
    await dao.deleteModule(module._id);
    res.sendStatus(204);
  });
}
