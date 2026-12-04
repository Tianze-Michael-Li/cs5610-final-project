import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
const schema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  username: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ["FACULTY", "STUDENT"], default: "STUDENT", required: true },
  firstName: { type: String, default: "" },
  lastName: { type: String, default: "" },
  email: { type: String, default: "" },
  dob: { type: String, default: "" },
  loginId: { type: String, default: "" },
  section: { type: String, default: "" },
  lastActivity: { type: String, default: "" },
  totalActivity: { type: String, default: "" },
}, { collection: "users", versionKey: false });
export type User = Omit<mongoose.InferSchemaType<typeof schema>, "password">;
export default schema;
