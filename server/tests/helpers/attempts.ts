import type { Express } from "express";
import type { Quiz } from "../../Kambaz/Quizzes/schema";
import { quizFixture, sampleQuestions } from "./quizzes";

export async function attemptFixture(app: Express, settings: Record<string, unknown> = {}) {
  const fixture = await quizFixture(app);
  const quizPath = `/api/quizzes/${fixture.quiz._id}`;
  const questions = sampleQuestions();
  questions[1] = { ...questions[1], type: "TRUE_FALSE", points: 1, correctAnswer: false };
  const quiz = (await fixture.faculty.agent.put(quizPath).send({
    published: true, timeLimit: null, shuffleAnswers: false, oneQuestionAtATime: false,
    questions, ...settings,
  }).expect(200)).body;
  await fixture.student.agent.post(`/api/users/current/courses/${fixture.course._id}`).expect(204);
  const saved: Quiz["questions"] = (await fixture.faculty.agent.get(`${quizPath}/questions`).expect(200)).body;
  const answers = Object.fromEntries(saved.map((question) => [question._id,
    question.type === "MULTIPLE_CHOICE" ? question.correctChoiceId!
      : question.type === "TRUE_FALSE" ? question.correctAnswer! : "  cSs  "]));
  return { ...fixture, quiz, quizPath, path: `${quizPath}/attempts`, questions: saved, answers };
}
