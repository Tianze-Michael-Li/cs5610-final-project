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

export type QuizType = "GRADED_QUIZ" | "PRACTICE_QUIZ" | "GRADED_SURVEY" | "UNGRADED_SURVEY";
export type AssignmentGroup = "QUIZZES" | "EXAMS" | "ASSIGNMENTS" | "PROJECT";
export type AnswerVisibility = "NEVER" | "AFTER_SUBMISSION" | "AFTER_DUE_DATE" | "AT_DATE";

export type QuizDraft = {
  title: string;
  description: string;
  quizType: QuizType;
  assignmentGroup: AssignmentGroup;
  shuffleAnswers: boolean;
  timeLimit: number | null;
  multipleAttempts: boolean;
  attemptLimit: number;
  showCorrectAnswers: AnswerVisibility;
  showCorrectAnswersAt: string | null;
  accessCode: string;
  oneQuestionAtATime: boolean;
  webcamRequired: boolean;
  lockQuestionsAfterAnswering: boolean;
  dueAt: string | null;
  availableAt: string | null;
  availableUntil: string | null;
};

export type QuizDetails = QuizListItem & Omit<QuizDraft, "accessCode"> & {
  accessCode?: string;
  requiresAccessCode: boolean;
};

type QuestionBase = {
  _id: string;
  title: string;
  points: number;
  question: string;
};

export type MultipleChoiceQuestion = QuestionBase & {
  type: "MULTIPLE_CHOICE";
  choices: { _id: string; text: string }[];
  correctChoiceId: string;
};
export type TrueFalseQuestion = QuestionBase & {
  type: "TRUE_FALSE";
  correctAnswer: boolean;
};
export type FillBlankQuestion = QuestionBase & {
  type: "FILL_IN_THE_BLANK";
  answers: string[];
};
export type QuizQuestion = MultipleChoiceQuestion | TrueFalseQuestion | FillBlankQuestion;
