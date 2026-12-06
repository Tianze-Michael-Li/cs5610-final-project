import { createHash, randomBytes } from "node:crypto";
import model from "./model";

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await model.create({
    _id: tokenHash(token),
    user: userId,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  return token;
}

export function findSession(token: string) {
  return model.findOne({ _id: tokenHash(token), expiresAt: { $gt: new Date() } }).lean();
}

export function deleteSession(token: string) {
  return model.deleteOne({ _id: tokenHash(token) });
}
