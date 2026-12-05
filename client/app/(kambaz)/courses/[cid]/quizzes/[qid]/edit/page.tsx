import QuizEditor from "../../QuizEditor";

export default async function EditQuizPage({ searchParams }: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab } = await searchParams;
  const initialTab = tab === "questions" ? "questions" : "details";
  return <QuizEditor key={initialTab} initialTab={initialTab} />;
}
