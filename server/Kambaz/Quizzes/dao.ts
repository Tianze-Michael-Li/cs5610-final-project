import model from "./model";
import Attempt from "../Attempts/model";

export default function QuizzesDao() {
  const findQuizzesForCourse = async (course: string, studentId?: string) => {
    const quizzes = await model.find({ course, ...(studentId ? { published: true } : {}) })
      .select("_id course title published points questionCount dueAt availableAt availableUntil").lean();
    const attempts = studentId
      ? await Attempt.find({ user: studentId, course, quiz: { $in: quizzes.map((quiz) => quiz._id) } })
        .select("quiz score submittedAt").sort({ submittedAt: -1, _id: -1 }).lean()
      : [];
    return quizzes.map((quiz) => {
      const attempt = attempts.find((item) => item.quiz === quiz._id);
      return { ...quiz, latestAttempt: attempt ? { score: attempt.score, submittedAt: attempt.submittedAt } : null };
    });
  };
  return { findQuizzesForCourse };
}
