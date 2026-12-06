import axios from "axios";

const TOKEN_KEY = "kambaz.session";

export function getSessionToken() {
  return typeof window === "undefined" ? null : sessionStorage.getItem(TOKEN_KEY);
}

export function setSessionToken(token: string) {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearSessionToken() {
  sessionStorage.removeItem(TOKEN_KEY);
}

const http = axios.create({
  baseURL: process.env.NEXT_PUBLIC_HTTP_SERVER || "http://localhost:4000",
  timeout: 10000,
});

http.interceptors.request.use((config) => {
  const token = getSessionToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

export default http;
