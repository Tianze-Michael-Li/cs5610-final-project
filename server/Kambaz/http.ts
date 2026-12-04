import type { ErrorRequestHandler } from "express";
import mongoose from "mongoose";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function pickFields(body: Record<string, unknown>, fields: string[]) {
  return Object.fromEntries(fields
    .filter((field) => Object.hasOwn(body, field))
    .map((field) => [field, body[field]]));
}
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message });
  } else if (error?.code === 11000) {
    res.status(409).json({ message: "This record already exists." });
  } else if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: "Invalid field value." });
  } else if (error?.type === "entity.parse.failed") {
    res.status(400).json({ message: "Invalid JSON." });
  } else {
    console.error(error);
    res.status(500).json({ message: "Unable to complete the request." });
  }
};
