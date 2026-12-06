import type { Express } from "express";
import request from "supertest";

export const password = "test-password";

export async function register(app: Express, username: string, role: "FACULTY" | "STUDENT" = "STUDENT") {
  const agent = request.agent(app);
  const { body } = await agent.post("/api/users/signup").send({ username, password, role }).expect(201);
  agent.set("Authorization", `Bearer ${body.token}`);
  return { agent, user: body.user, token: body.token as string };
}

export async function signin(agent: ReturnType<typeof request.agent>, username: string, secret = password) {
  const { body } = await agent.post("/api/users/signin").send({ username, password: secret }).expect(200);
  agent.set("Authorization", `Bearer ${body.token}`);
  return body.user;
}

export async function courseFixture(app: Express) {
  const [faculty, otherFaculty, student, otherStudent] = await Promise.all([
    register(app, "faculty", "FACULTY"), register(app, "other-faculty", "FACULTY"),
    register(app, "student"), register(app, "other-student"),
  ]);
  const { body: course } = await faculty.agent.post("/api/users/current/courses")
    .send({ _id: "0", name: "Web Development", number: "CS5610", image: "/images/reactjs.jpg" }).expect(201);
  return { faculty, otherFaculty, student, otherStudent, course };
}
