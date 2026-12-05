const content: Record<string, { statement: string; prompt: string; answers: string[] }> = {
  "dev-available": {
    statement: "HTML describes the structure of a web page.",
    prompt: "The HTML element used for a hyperlink is ____.", answers: ["a", "<a>"],
  },
  "dev-closed": {
    statement: "CSS controls how a web page is presented.",
    prompt: "The CSS property that sets text color is ____.", answers: ["color"],
  },
  "dev-upcoming": {
    statement: "A JavaScript array can hold multiple values.",
    prompt: "Use ____ to declare a variable that cannot be reassigned.", answers: ["const"],
  },
  "dev-draft": {
    statement: "React components can return JSX.",
    prompt: "The React hook used for component state is ____.", answers: ["useState"],
  },
};

export function demoQuestions(quizId: string) {
  const item = content[quizId];
  return [
    { _id: `${quizId}-q1`, title: "True or false", points: 5, type: "TRUE_FALSE",
      question: `<p>${item.statement}</p>`, correctAnswer: true },
    { _id: `${quizId}-q2`, title: "Fill in the blank", points: 5, type: "FILL_IN_THE_BLANK",
      question: `<p>${item.prompt}</p>`, answers: item.answers },
  ];
}
