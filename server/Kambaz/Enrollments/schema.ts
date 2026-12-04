import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
const schema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  user: { type: String, ref: "UserModel", required: true },
  course: { type: String, ref: "CourseModel", required: true },
}, { collection: "enrollments", versionKey: false });
schema.index({ user: 1, course: 1 }, { unique: true });
export default schema;
