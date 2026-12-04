import bcrypt from "bcryptjs";
import model from "./model";
import { HttpError } from "../http";

export default function UsersDao() {
  const findUserById = (id: string) => model.findById(id).lean();
  const findUserByUsername = (username: string) => model.findOne({ username });
  const createUser = async (user: { username: string; password: string; role: "FACULTY" | "STUDENT" }) => {
    const created = await model.create({ ...user, password: await hashPassword(user.password) });
    return findUserById(created._id);
  };
  const findUserByCredentials = async (username: string, password: string) => {
    const user = await model.findOne({ username }).select("+password");
    if (!user || !await bcrypt.compare(password, user.password)) return null;
    return findUserById(user._id);
  };
  const updateUser = async (id: string, fields: Record<string, unknown>) => {
    if (fields.password !== undefined) fields.password = await hashPassword(fields.password);
    return model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true }).lean();
  };
  return { findUserById, findUserByUsername, createUser, findUserByCredentials, updateUser };
}
export async function hashPassword(password: unknown) {
  if (typeof password !== "string" || !password || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, "Password must contain between 1 and 72 bytes.");
  }
  return bcrypt.hash(password, 10);
}
