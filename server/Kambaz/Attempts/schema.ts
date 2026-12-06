import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import questionSchema from "../Quizzes/questionSchema";
const schema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  quiz: { type: String, ref: "QuizModel", required: true },
  course: { type: String, ref: "CourseModel", required: true },
  user: { type: String, ref: "UserModel", required: true },
  status: { type: String, enum: ["IN_PROGRESS", "SUBMITTED"], default: "SUBMITTED" },
  attemptNumber: Number,
  startedAt: Date,
  expiresAt: { type: Date, default: null },
  questions: { type: [questionSchema], default: undefined },
  oneQuestionAtATime: { type: Boolean, default: true },
  lockQuestionsAfterAnswering: { type: Boolean, default: false },
  answers: { type: mongoose.Schema.Types.Mixed, default: undefined },
  points: { type: Number, min: 0 },
  score: { type: Number, default: null, min: 0 },
  submittedAt: { type: Date, default: null },
}, { collection: "attempts", versionKey: false });
schema.index({ user: 1, quiz: 1, submittedAt: -1 });
schema.index({ user: 1, quiz: 1 }, {
  unique: true, partialFilterExpression: { status: "IN_PROGRESS" },
});
schema.index({ user: 1, quiz: 1, attemptNumber: 1 }, {
  unique: true, partialFilterExpression: { attemptNumber: { $type: "number" } },
});
export type Attempt = mongoose.InferSchemaType<typeof schema>;
export default schema;
