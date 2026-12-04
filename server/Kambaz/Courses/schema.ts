import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
const schema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  name: { type: String, required: true, trim: true },
  number: { type: String, default: "" },
  startDate: { type: String, default: "" },
  endDate: { type: String, default: "" },
  department: { type: String, default: "" },
  credits: { type: Number, default: 4, min: 0 },
  description: { type: String, default: "" },
  image: { type: String, default: "" },
  owner: { type: String, ref: "UserModel", required: true, index: true },
}, { collection: "courses", versionKey: false });
export default schema;
