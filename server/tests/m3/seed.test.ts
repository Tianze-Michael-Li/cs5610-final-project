import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import request from "supertest";
import Quiz from "../../Kambaz/Quizzes/model";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();
const run = promisify(execFile);

test("seed supplies real questions, repairs old demo metadata, and preserves edited quizzes", async () => {
  const seed = () => run(process.execPath, ["--import", "tsx", "scripts/seed.ts"], {
    cwd: fileURLToPath(new URL("../../", import.meta.url)),
    env: { ...process.env, NODE_ENV: "test", MONGO_CONNECTION_STRING: testApp.databaseUri, DEV_SEED_PASSWORD: "seed-test-password" },
  });
  await seed();
  const quizzes = await Quiz.find();
  assert.equal(quizzes.length, 4);
  for (const quiz of quizzes) {
    assert.equal(quiz.questions.length, quiz.questionCount);
    assert.equal(quiz.questions.reduce((sum, question) => sum + question.points, 0), quiz.points);
  }
  const faculty = request.agent(testApp.app);
  await faculty.post("/api/users/signin").send({ username: "faculty", password: "seed-test-password" }).expect(200);
  await faculty.put("/api/quizzes/dev-available").send({ title: "My edited quiz", questions: [] }).expect(200);
  await mongoose.connection.db!.collection<{ _id: string }>("quizzes")
    .updateOne({ _id: "dev-draft" }, { $unset: { questions: "" } });
  await seed();
  const edited = (await faculty.get("/api/quizzes/dev-available").expect(200)).body;
  assert.equal(edited.title, "My edited quiz");
  assert.equal(edited.questionCount, 0);
  assert.equal(edited.points, 0);
  assert.deepEqual((await faculty.get("/api/quizzes/dev-available/questions")).body, []);
  assert.equal((await faculty.get("/api/quizzes/dev-draft/questions")).body.length, 2);
  assert.equal(await Quiz.countDocuments(), 4);
});
