import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import questionSchema from "./questionSchema";
const schema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  course: { type: String, ref: "CourseModel", required: true, index: true },
  title: { type: String, default: "New Quiz", required: true },
  description: { type: String, default: "" },
  quizType: { type: String, enum: ["GRADED_QUIZ", "PRACTICE_QUIZ", "GRADED_SURVEY", "UNGRADED_SURVEY"], default: "GRADED_QUIZ" },
  assignmentGroup: { type: String, enum: ["QUIZZES", "EXAMS", "ASSIGNMENTS", "PROJECT"], default: "QUIZZES" },
  shuffleAnswers: { type: Boolean, default: true },
  timeLimit: { type: Number, default: 20, min: 1 },
  multipleAttempts: { type: Boolean, default: false },
  attemptLimit: { type: Number, default: 1, min: 1 },
  showCorrectAnswers: { type: String, enum: ["NEVER", "AFTER_SUBMISSION", "AFTER_DUE_DATE", "AT_DATE"], default: "NEVER" },
  showCorrectAnswersAt: { type: Date, default: null },
  accessCode: { type: String, default: "" },
  oneQuestionAtATime: { type: Boolean, default: true },
  webcamRequired: { type: Boolean, default: false },
  lockQuestionsAfterAnswering: { type: Boolean, default: false },
  published: { type: Boolean, default: false },
  points: { type: Number, default: 0, min: 0 },
  questionCount: { type: Number, default: 0, min: 0 },
  dueAt: { type: Date, default: null },
  availableAt: { type: Date, default: null },
  availableUntil: { type: Date, default: null },
  questions: { type: [questionSchema], default: [] },
}, { collection: "quizzes", versionKey: false });
export type Quiz = mongoose.InferSchemaType<typeof schema>;
export default schema;
