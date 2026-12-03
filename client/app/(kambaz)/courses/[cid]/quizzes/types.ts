export type QuizListItem = {
  _id: string;
  course: string;
  title: string;
  published: boolean;
  points: number;
  questionCount: number;
  dueAt: string | null;
  availableAt: string | null;
  availableUntil: string | null;
  latestAttempt: {
    score: number;
    submittedAt: string;
  } | null;
};

export type QuizSort = "name" | "due" | "available";
