import "dotenv/config";
import mongoose from "mongoose";
import User from "../Kambaz/Users/model";
import { hashPassword } from "../Kambaz/Users/dao";
import Course from "../Kambaz/Courses/model";
import Enrollment from "../Kambaz/Enrollments/model";
import Module from "../Kambaz/Modules/model";
import Assignment from "../Kambaz/Assignments/model";
import Quiz from "../Kambaz/Quizzes/model";
import Attempt from "../Kambaz/Attempts/model";
import { demoQuestions } from "./quizQuestions";

if (process.env.NODE_ENV === "production") throw new Error("Seed accounts are for local development only.");
if (!process.env.MONGO_CONNECTION_STRING) throw new Error("Set MONGO_CONNECTION_STRING in server/.env.");
await mongoose.connect(process.env.MONGO_CONNECTION_STRING);
try {
  const password = await hashPassword(process.env.DEV_SEED_PASSWORD || "course-demo");
  for (const [username, role] of [
    ["faculty", "FACULTY"], ["faculty2", "FACULTY"],
    ["student", "STUDENT"], ["student2", "STUDENT"],
  ]) {
    const _id = `dev-${username}`;
    await User.updateOne({ _id }, { $setOnInsert: { _id, username, role, password } }, { upsert: true });
  }
  for (const course of [
    {
      _id: "dev-web", name: "Web Development", number: "CS5610", owner: "dev-faculty", image: "/images/reactjs.jpg",
      description: "Build web applications with React, Next.js, Express, and MongoDB.",
    },
    {
      _id: "dev-databases", name: "Database Design", number: "DEMO", owner: "dev-faculty", image: "/images/mongodb.jpg",
      description: "Practice data modeling, MongoDB queries, and relationships between collections.",
    },
    {
      _id: "dev-other", name: "Another Faculty Course", number: "DEMO", owner: "dev-faculty2", image: "/images/nodejs.jpg",
      description: "Create an Express API and connect it to a web application.",
    },
  ]) {
    await Course.updateOne({ _id: course._id }, {
      $setOnInsert: course,
    }, { upsert: true });
  }
  for (const user of ["dev-student", "dev-student2"]) {
    await Enrollment.updateOne({ user, course: "dev-web" },
      { $setOnInsert: { user, course: "dev-web" } }, { upsert: true });
  }
  await Module.updateOne({ _id: "dev-module" }, {
    $setOnInsert: { _id: "dev-module", course: "dev-web", name: "Week 1", description: "Getting started" },
  }, { upsert: true });
  await Assignment.updateOne({ _id: "dev-assignment" }, {
    $setOnInsert: { _id: "dev-assignment", course: "dev-web", title: "HTML Practice", description: "Create an HTML page with headings, paragraphs, links, a list, and a form.", points: 100 },
  }, { upsert: true });
  const now = Date.now();
  const days = (n: number) => new Date(now + n * 86400000);
  for (const quiz of [
    { _id: "dev-available", title: "HTML Quiz", published: true, availableAt: days(-2), availableUntil: days(7), dueAt: days(5) },
    { _id: "dev-closed", title: "CSS Quiz", published: true, availableAt: days(-7), availableUntil: days(-1), dueAt: days(-2) },
    { _id: "dev-upcoming", title: "JavaScript Quiz", published: true, availableAt: days(3), availableUntil: days(10), dueAt: days(9) },
    { _id: "dev-draft", title: "React Quiz", published: false, availableAt: null, availableUntil: null, dueAt: null },
  ]) {
    const questions = demoQuestions(quiz._id);
    await Quiz.updateOne({ _id: quiz._id }, {
      $setOnInsert: { ...quiz, course: "dev-web", points: 10, questionCount: 2, questions },
    }, { upsert: true });
    await Quiz.updateOne({ _id: quiz._id, questions: { $exists: false }, points: 10, questionCount: 2 }, {
      $set: { questions },
    });
  }
  for (const attempt of [
    { _id: "dev-attempt-old", user: "dev-student", score: 6, submittedAt: days(-2) },
    { _id: "dev-attempt-latest", user: "dev-student", score: 0, submittedAt: days(-1) },
    { _id: "dev-attempt-other", user: "dev-student2", score: 8, submittedAt: days(-1) },
  ]) {
    await Attempt.updateOne({ _id: attempt._id }, {
      $setOnInsert: { ...attempt, quiz: "dev-available", course: "dev-web" },
    }, { upsert: true });
  }
  console.log("Development data ready. Accounts: faculty, faculty2, student, student2.");
  console.log("Existing records were kept; missing M1 demo questions were filled in. See README for the development password.");
} finally {
  await mongoose.disconnect();
}
