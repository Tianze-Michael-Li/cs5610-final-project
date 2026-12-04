import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
const lessonSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  name: { type: String, required: true },
  description: { type: String, default: "" },
  module: { type: String, required: true },
}, { versionKey: false });
const schema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  course: { type: String, ref: "CourseModel", required: true, index: true },
  lessons: { type: [lessonSchema], default: [] },
}, { collection: "modules", versionKey: false });
export default schema;
