import type { Express } from "express";
import request from "supertest";

export const password = "test-password";

export async function register(app: Express, username: string, role: "FACULTY" | "STUDENT" = "STUDENT") {
  const agent = request.agent(app);
  const { body } = await agent.post("/api/users/signup").send({ username, password, role }).expect(201);
  return { agent, user: body };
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
