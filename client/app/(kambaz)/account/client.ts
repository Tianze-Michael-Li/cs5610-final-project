import axios from "axios";
import type { User, UserRole } from "./AccountContext";

const axiosWithCredentials = axios.create({
  baseURL: process.env.NEXT_PUBLIC_HTTP_SERVER || "http://localhost:4000",
  withCredentials: true,
  timeout: 10000,
});
const USERS_API = "/api/users";

function readUser(data: unknown): User {
  if (
    !data || typeof data !== "object" ||
    !("_id" in data) || typeof data._id !== "string" ||
    !("username" in data) || typeof data.username !== "string" ||
    !("role" in data) || typeof data.role !== "string" ||
    !["FACULTY", "STUDENT", "TA", "ADMIN", "USER"].includes(data.role)
  ) {
    throw new Error("Invalid account response");
  }
  return data as User;
}

export const signin = async (credentials: { username: string; password: string }) => {
  const response = await axiosWithCredentials.post(
    `${USERS_API}/signin`,
    credentials,
  );
  return readUser(response.data);
};
export const signup = async (user: {
  username: string;
  password: string;
  role: Extract<UserRole, "FACULTY" | "STUDENT">;
}) => {
  const response = await axiosWithCredentials.post(
    `${USERS_API}/signup`,
    user,
  );
  return readUser(response.data);
};
export const updateUser = async (user: User) => {
  const { password, ...profile } = user;
  const changes = password ? { ...profile, password } : profile;
  const response = await axiosWithCredentials.put(
    `${USERS_API}/${user._id}`,
    changes,
  );
  return readUser(response.data);
};
export const profile = async () => {
  const response = await axiosWithCredentials.get(
    `${USERS_API}/profile`,
  );
  return readUser(response.data);
};
export const signout = async () => {
  const response = await axiosWithCredentials.post(
    `${USERS_API}/signout`,
  );
  return response.data;
};
