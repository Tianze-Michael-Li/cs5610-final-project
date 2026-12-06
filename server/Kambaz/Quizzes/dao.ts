import model from "./model";
import Attempt from "../Attempts/model";
import type { Quiz } from "./schema";
import { pickFields } from "../http";

const metadata = "_id course title published points questionCount dueAt availableAt availableUntil";
const settings = [
  "description", "quizType", "assignmentGroup", "shuffleAnswers", "timeLimit", "multipleAttempts",
  "attemptLimit", "showCorrectAnswers", "showCorrectAnswersAt", "oneQuestionAtATime", "webcamRequired",
  "lockQuestionsAfterAnswering",
];

export default function QuizzesDao() {
  const findQuizzesForCourse = async (course: string, studentId?: string) => {
    const quizzes = await model.find({ course, ...(studentId ? { published: true } : {}) })
      .select(metadata).lean();
    const attempts = studentId
      ? await Attempt.find({ user: studentId, course, submittedAt: { $ne: null }, quiz: { $in: quizzes.map((quiz) => quiz._id) } })
        .select("quiz score submittedAt").sort({ submittedAt: -1, attemptNumber: -1, _id: -1 }).lean()
      : [];
    return quizzes.map((quiz) => {
      const attempt = attempts.find((item) => item.quiz === quiz._id);
      return { ...quiz, latestAttempt: attempt ? { score: attempt.score, submittedAt: attempt.submittedAt } : null };
    });
  };
  const findQuizById = (id: string) => model.findById(id);
  const createQuiz = (course: string, title: string) => model.create({ course, title });
  const updateQuiz = (id: string, changes: Record<string, unknown>) =>
    model.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after", runValidators: true });
  const deleteQuiz = async (id: string) => {
    await Attempt.deleteMany({ quiz: id });
    await model.deleteOne({ _id: id });
  };
  const details = async (quiz: Quiz, studentId?: string) => {
    const attempt = studentId
      ? await Attempt.findOne({ quiz: quiz._id, user: studentId, submittedAt: { $ne: null } })
        .sort({ submittedAt: -1, attemptNumber: -1, _id: -1 }).lean()
      : null;
    return {
      ...pickFields(quiz, [...metadata.split(" "), ...settings]),
      ...(studentId ? {} : { accessCode: quiz.accessCode }),
      requiresAccessCode: Boolean(quiz.accessCode),
      latestAttempt: attempt ? { score: attempt.score, submittedAt: attempt.submittedAt } : null,
    };
  };
  return { findQuizzesForCourse, findQuizById, createQuiz, updateQuiz, deleteQuiz, details };
}
