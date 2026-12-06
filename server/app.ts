import express from "express";
import cors from "cors";
import UserRoutes from "./Kambaz/Users/routes";
import CourseRoutes from "./Kambaz/Courses/routes";
import EnrollmentRoutes from "./Kambaz/Enrollments/routes";
import ModuleRoutes from "./Kambaz/Modules/routes";
import AssignmentRoutes from "./Kambaz/Assignments/routes";
import QuizRoutes from "./Kambaz/Quizzes/routes";
import AttemptRoutes from "./Kambaz/Attempts/routes";
import { errorHandler } from "./Kambaz/http";

type AppOptions = {
  clientUrl: string;
  production?: boolean;
};
export function createApp({ clientUrl, production = false }: AppOptions) {
  const app = express();
  if (production) app.set("trust proxy", 1);
  app.use(cors({ origin: clientUrl }));
  app.use(express.json());
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  UserRoutes(app);
  CourseRoutes(app);
  EnrollmentRoutes(app);
  ModuleRoutes(app);
  AssignmentRoutes(app);
  QuizRoutes(app);
  AttemptRoutes(app);
  app.use((_req, res) => res.status(404).json({ message: "Not found" }));
  app.use(errorHandler);
  return app;
}
