import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  user: { type: String, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { collection: "auth_sessions", versionKey: false });

export default schema;
