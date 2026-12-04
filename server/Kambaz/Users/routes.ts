import type { Express } from "express";
import UsersDao from "./dao";
import { requireSignin, startSession } from "../auth";
import { HttpError, pickFields } from "../http";

export default function UserRoutes(app: Express) {
  const dao = UsersDao();
  app.post("/api/users/signup", async (req, res) => {
    const { username, password, role = "STUDENT" } = req.body ?? {};
    if (typeof username !== "string" || !username.trim() || !["FACULTY", "STUDENT"].includes(role)) {
      throw new HttpError(400, "Enter a username and choose Faculty or Student.");
    }
    const user = await dao.createUser({ username: username.trim(), password, role });
    await startSession(req, user!._id);
    res.status(201).json(user);
  });
  app.post("/api/users/signin", async (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== "string" || typeof password !== "string") throw new HttpError(400, "Username and password are required.");
    const user = await dao.findUserByCredentials(username.trim(), password);
    if (!user) throw new HttpError(401, "Incorrect username or password.");
    await startSession(req, user._id);
    res.json(user);
  });
  app.get("/api/users/profile", requireSignin, (_req, res) => res.json(res.locals.currentUser));
  app.put("/api/users/:id", requireSignin, async (req, res) => {
    if (req.params.id !== res.locals.currentUser._id) throw new HttpError(403, "You can only edit your own profile.");
    const fields = pickFields(req.body ?? {}, ["username", "password", "firstName", "lastName", "email", "dob", "loginId", "section"]);
    if (fields.password === "") delete fields.password;
    res.json(await dao.updateUser(res.locals.currentUser._id, fields));
  });
  app.post("/api/users/signout", async (req, res) => {
    await new Promise<void>((resolve, reject) => req.session.destroy((error) => error ? reject(error) : resolve()));
    res.clearCookie("kambaz.sid", { path: "/" });
    res.sendStatus(204);
  });
}
