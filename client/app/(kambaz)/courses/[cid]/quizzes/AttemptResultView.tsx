import { formatQuizDate } from "./list";
import { RichText } from "./RichTextEditor";
import type { AttemptQuestion, AttemptResult } from "./attemptTypes";

function answerText(question: AttemptQuestion, answer: string | boolean | null) {
  if (answer === null || answer === "") return "No answer";
  if (typeof answer === "boolean") return answer ? "True" : "False";
  if (question.type === "MULTIPLE_CHOICE")
    return question.choices?.find((choice) => choice._id === answer)?.text ?? "Choice unavailable";
  return answer;
}

export default function AttemptResultView({ result }: { result: AttemptResult }) {
  return <section aria-label="Quiz results" className="space-y-4">
    <h2 className="text-xl font-semibold">Score: {result.score} / {result.points}</h2>
    <p>Submitted <time dateTime={result.submittedAt}>{formatQuizDate(result.submittedAt)}</time></p>
    {result.questions.map(({ question, answer, correct, correctAnswer }, index) => (
      <article key={question._id} className="rounded border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">{index + 1}. {question.title}</h3>
          <span className={correct ? "text-green-700" : "text-red-700"}>{correct ? "✓ Correct" : "✗ Incorrect"}</span>
        </div>
        <RichText html={question.question} className="my-2" />
        <p>Your answer: {answerText(question, answer)}</p>
        {correctAnswer !== undefined && <p>Correct answer: {answerText(question, correctAnswer)}</p>}
      </article>
    ))}
  </section>;
}
