import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const choiceSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  text: { type: String, required: true },
});

const questionSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  title: { type: String, required: true },
  points: { type: Number, required: true, min: 0 },
  question: { type: String, required: true },
  type: { type: String, required: true, enum: ["MULTIPLE_CHOICE", "TRUE_FALSE", "FILL_IN_THE_BLANK"] },
  choices: { type: [choiceSchema], default: undefined },
  correctChoiceId: String,
  correctAnswer: Boolean,
  answers: { type: [String], default: undefined },
});

export default questionSchema;
