import type { Express } from "express";
import { courseFixture } from "./fixtures";

export function multipleChoiceQuestion() {
  return {
    type: "MULTIPLE_CHOICE" as const, title: "HTML links", points: 2,
    question: "<p>Which element creates a link?</p>",
    choices: [{ _id: "link", text: "<a>" }, { _id: "paragraph", text: "<p>" }],
    correctChoiceId: "link",
  };
}

export function trueFalseQuestion() {
  return {
    type: "TRUE_FALSE" as const, title: "CSS", points: 0,
    question: "<p>CSS controls presentation.</p>", correctAnswer: true,
  };
}

export function fillBlankQuestion() {
  return {
    type: "FILL_IN_THE_BLANK" as const, title: "Stylesheets", points: 3,
    question: "<p>Web pages are styled with ____.</p>", answers: ["CSS", "Cascading Style Sheets"],
  };
}

export function sampleQuestions() {
  return [multipleChoiceQuestion(), trueFalseQuestion(), fillBlankQuestion()];
}

export async function quizFixture(app: Express) {
  const fixture = await courseFixture(app);
  const { body: quiz } = await fixture.faculty.agent.post(`/api/courses/${fixture.course._id}/quizzes`)
    .send({ title: "Web Quiz" }).expect(201);
  return { ...fixture, quiz };
}
