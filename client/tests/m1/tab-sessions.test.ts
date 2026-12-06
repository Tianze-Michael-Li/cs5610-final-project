import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AxiosError, type AxiosAdapter } from "axios";
import http, { getSessionToken, setSessionToken } from "@/app/(kambaz)/http";
import * as accounts from "@/app/(kambaz)/account/client";
import { findMyCourses } from "@/app/(kambaz)/courses/client";
import { findQuizzesForCourse } from "@/app/(kambaz)/courses/[cid]/quizzes/client";
import { readAttemptStatus } from "@/app/(kambaz)/courses/[cid]/quizzes/attemptClient";
import { faculty, student } from "../helpers/fixtures";

const originalAdapter = http.defaults.adapter;
const adapter = vi.fn<AxiosAdapter>();

function tabStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

function reply(data: unknown) {
  adapter.mockImplementationOnce(async (config) => ({
    data, status: 200, statusText: "OK", headers: {}, config,
  }));
}

beforeEach(() => {
  adapter.mockReset();
  http.defaults.adapter = adapter;
  vi.stubGlobal("sessionStorage", tabStorage());
});
afterEach(() => {
  http.defaults.adapter = originalAdapter;
  vi.unstubAllGlobals();
});

test("separate tab storage keeps sign-in, signup and signout independent", async () => {
  const firstTab = sessionStorage;
  reply({ user: faculty, token: "faculty-token" });
  await expect(accounts.signin({ username: faculty.username, password: "test-password" })).resolves.toEqual(faculty);
  expect(getSessionToken()).toBe("faculty-token");

  const secondTab = tabStorage();
  vi.stubGlobal("sessionStorage", secondTab);
  expect(getSessionToken()).toBeNull();
  reply({ user: student, token: "student-token" });
  await expect(accounts.signup({ username: student.username, password: "test-password", role: "STUDENT" })).resolves.toEqual(student);
  reply(student);
  await expect(accounts.profile()).resolves.toEqual(student);
  expect(adapter.mock.lastCall?.[0].headers.get("Authorization")).toBe("Bearer student-token");

  vi.stubGlobal("sessionStorage", firstTab);
  reply(faculty);
  await expect(accounts.profile()).resolves.toEqual(faculty);
  expect(adapter.mock.lastCall?.[0].headers.get("Authorization")).toBe("Bearer faculty-token");
  reply(undefined);
  await accounts.signout();
  expect(getSessionToken()).toBeNull();

  vi.stubGlobal("sessionStorage", secondTab);
  expect(getSessionToken()).toBe("student-token");
  reply(student);
  await expect(accounts.profile()).resolves.toEqual(student);
});

test("profile, courses, quizzes and attempts use the tab's current token on each request", async () => {
  const status = { attemptsUsed: 0, attemptLimit: 1, canStart: true, reason: null, requiresAccessCode: false, latest: null, active: null };
  for (const token of ["first-login", "second-login"]) {
    setSessionToken(token);
    reply(student); reply([]); reply([]); reply(status);
    await accounts.profile();
    await findMyCourses();
    await findQuizzesForCourse("course-1");
    await readAttemptStatus("quiz-1");
    for (const [config] of adapter.mock.calls.slice(-4)) {
      expect(config.headers.get("Authorization")).toBe(`Bearer ${token}`);
      expect(config.withCredentials).not.toBe(true);
    }
  }
});

test("a fresh tab stays signed out and an expired session is cleared", async () => {
  await expect(accounts.profile()).resolves.toBeNull();
  expect(adapter).not.toHaveBeenCalled();
  setSessionToken("expired");
  adapter.mockImplementationOnce(async (config) => {
    throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, {
      data: {}, status: 401, statusText: "Unauthorized", headers: {}, config,
    });
  });
  await expect(accounts.profile()).rejects.toThrow("Unauthorized");
  expect(getSessionToken()).toBeNull();
});

test("failed sign-in and temporary profile errors preserve the existing tab session", async () => {
  setSessionToken("current-login");
  adapter.mockRejectedValueOnce(new Error("Request failed"));
  await expect(accounts.signin({ username: "other", password: "wrong" })).rejects.toThrow();
  expect(getSessionToken()).toBe("current-login");
  adapter.mockRejectedValueOnce(new Error("Network error"));
  await expect(accounts.profile()).rejects.toThrow("Network error");
  expect(getSessionToken()).toBe("current-login");
});
