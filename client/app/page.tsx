import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-3xl font-semibold">Kambaz Quizzes</h1>
      <p className="mt-3">CS5610 Web Development Final Project</p>
      <ul aria-label="Project team" className="mt-3">
        <li>Zhihao Qian — CS5610, Section 09</li>
        <li>Tianze Li — CS5610, Section 09</li>
      </ul>
      <a
        className="mt-4 inline-block text-blue-700 underline"
        href="https://github.com/Tianze-Michael-Li/cs5610-final-project"
      >
        GitHub repository
      </a>
      <p className="mt-6">
        <Link className="text-blue-700 underline" href="/account/signin">
          Open Kambaz
        </Link>
      </p>
    </main>
  );
}
