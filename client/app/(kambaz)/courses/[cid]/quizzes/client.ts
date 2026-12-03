import axios from "axios";
import type { QuizListItem } from "./types";

const http = axios.create({ withCredentials: true });
const HTTP_SERVER = process.env.NEXT_PUBLIC_HTTP_SERVER;

export async function findQuizzesForCourse(courseId: string, signal?: AbortSignal) {
  const response = await http.get<QuizListItem[]>(
    `${HTTP_SERVER}/api/courses/${encodeURIComponent(courseId)}/quizzes`,
    { signal },
  );
  if (!Array.isArray(response.data)) {
    throw new Error("Expected a list of quizzes");
  }
  return response.data;
}

export function quizLoadError(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) {
      return "Your session has ended. Sign in again to view quizzes.";
    }
    if (error.response?.status === 403) {
      return "You do not have permission to view quizzes for this course.";
    }
  }
  return "Unable to load quizzes. Please try again.";
}
