import axios from "axios";
import http, { getSessionToken, setSessionToken, clearSessionToken } from "../http";
import type { User, UserRole } from "./AccountContext";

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

function readSession(data: { user: User; token: string }) {
  const user = readUser(data.user);
  if (typeof data.token !== "string" || !data.token) throw new Error("Invalid session response");
  setSessionToken(data.token);
  return user;
}

export const signin = async (credentials: { username: string; password: string }) => {
  const response = await http.post(
    `${USERS_API}/signin`,
    credentials,
  );
  return readSession(response.data);
};
export const signup = async (user: {
  username: string;
  password: string;
  role: Extract<UserRole, "FACULTY" | "STUDENT">;
}) => {
  const response = await http.post(
    `${USERS_API}/signup`,
    user,
  );
  return readSession(response.data);
};
export const updateUser = async (user: User) => {
  const { password, ...profile } = user;
  const changes = password ? { ...profile, password } : profile;
  const response = await http.put(
    `${USERS_API}/${user._id}`,
    changes,
  );
  return readUser(response.data);
};
export const profile = async () => {
  const token = getSessionToken();
  if (!token) return null;
  try {
    const response = await http.get(`${USERS_API}/profile`);
    return readUser(response.data);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401 && getSessionToken() === token) {
      clearSessionToken();
    }
    throw error;
  }
};
export const signout = async () => {
  const token = getSessionToken();
  const response = await http.post(
    `${USERS_API}/signout`,
  );
  if (getSessionToken() === token) clearSessionToken();
  return response.data;
};
