import type { User } from "@/app/(kambaz)/account/AccountContext";
import type { QuizListItem } from "@/app/(kambaz)/courses/[cid]/quizzes/types";

export const student: User = {
  _id: "student-1", username: "student", role: "STUDENT",
  firstName: "", lastName: "", email: "", loginId: "", section: "",
  lastActivity: "", totalActivity: "",
};
export const faculty: User = {
  ...student, _id: "faculty-1", username: "faculty", role: "FACULTY",
};

export function makeQuiz(overrides: Partial<QuizListItem> = {}): QuizListItem {
  return {
    _id: "quiz-1", course: "course-1", title: "HTML Quiz", published: true,
    points: 10, questionCount: 2, dueAt: null, availableAt: null,
    availableUntil: null, latestAttempt: null,
    ...overrides,
  };
}
