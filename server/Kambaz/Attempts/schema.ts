import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
const schema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  quiz: { type: String, ref: "QuizModel", required: true },
  course: { type: String, ref: "CourseModel", required: true },
  user: { type: String, ref: "UserModel", required: true },
  score: { type: Number, required: true, min: 0 },
  submittedAt: { type: Date, required: true },
}, { collection: "attempts", versionKey: false });
schema.index({ user: 1, quiz: 1, submittedAt: -1 });
export default schema;
