import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
const schema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  course: { type: String, ref: "CourseModel", required: true, index: true },
  title: { type: String, default: "New Quiz", required: true },
  published: { type: Boolean, default: false },
  points: { type: Number, default: 0, min: 0 },
  questionCount: { type: Number, default: 0, min: 0 },
  dueAt: { type: Date, default: null },
  availableAt: { type: Date, default: null },
  availableUntil: { type: Date, default: null },
}, { collection: "quizzes", versionKey: false });
export default schema;
