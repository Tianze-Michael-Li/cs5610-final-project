# CS5610 Final Project

Kambaz Quizzes for CS5610 Web Development.

We are extending Kambaz with faculty quiz management and student quiz attempts, using a Next.js client, an Express API, and MongoDB.

Requirements: [Kambaz Quizzes](https://kambaz.dev/2026/fall/webdev/project/quizzes) · [Common deliverables](https://kambaz.dev/2026/fall/webdev/project)

## Team

| Member | GitHub | Main responsibility | Course section |
| --- | --- | --- | --- |
| Zhihao Qian | [zqian3-n](https://github.com/zqian3-n) | Frontend: pages, client state, API integration | CS5610 SEC09 |
| Tianze Li | [Tianze-Michael-Li](https://github.com/Tianze-Michael-Li) | Backend: API, MongoDB, permissions, backend deployment | To confirm |

Both teammates review changes and check the complete application together.

## Current handoff: M1 frontend → backend

Updated: **2026-12-03**. Frontend branch: `feature/quiz-list`.

The first frontend increment is ready for backend implementation. The server currently implements only `GET /api/health`; account, course, and quiz requests still need real backend endpoints. This is not yet a working full-stack release.

### Completed — Zhihao

- Integrated the existing A5 Kambaz layout, navigation, account pages, and dashboard into `client/`.
- Connected sign-in, sign-up, profile, session restoration, course management, and enrollment UI to HTTP clients. Sign-up supports Faculty and Student roles.
- Added the read-only course quiz list: faculty/student views, published filtering, availability, due dates, points, question count, and the student's latest score.
- Added name search, sorting, loading/empty states, error messages, and retry. Switching courses cancels the previous quiz request.

Quiz creation, details editing, question editing, preview, taking quizzes, and results are still planned. Reused A5 pages are retained, but their presence does not mean their backend integration is complete.

### Next — Tianze

Use [docs/API.md](docs/API.md) for the exact paths and response fields already used by the frontend.

1. Add MongoDB persistence and session-based account endpoints. Support Faculty/Student registration and credentialed requests from the client origin.
2. Implement course ownership, course management, and enrollment endpoints. Return each faculty member's own courses and each student's enrolled courses.
3. Implement `GET /api/courses/:cid/quizzes`, with course permissions, published filtering, and the current student's latest attempt.
4. Document database configuration and a reproducible way to create development accounts, courses, and quizzes. Add any required variable names to `server/.env.example` without secrets.
5. Check the real client/API flow below, then update this handoff and `docs/API.md` in the same PR. Record what works, what remains blocked, how to run it, and the next frontend task.

If a response shape needs to change, agree on it before implementing dependent screens and update both the API document and client types.

### Next frontend increment

After the M1 backend is available, Zhihao checks the real integration, then implements quiz management and the Details editor. Agree on the create/update/delete/publish endpoints before starting that increment.

| Increment | Scope | Current status |
| --- | --- | --- |
| M1 | A5 integration and read-only quiz list | Frontend ready; backend integration pending |
| M2 | Quiz management and Details editor | Planned |
| M3 | Questions editor: multiple choice, true/false, fill in the blank | Planned |
| M4 | Faculty preview, student attempts, grading/results, attempt limits | Planned |

Before final submission, also finish the deployed client/API, landing-page team names and sections, repository links, and the required short design/user document. Deployment URLs are pending.

## Repository layout

- `client/`: Next.js, React, TypeScript, Tailwind CSS, and Zustand
- `server/`: Express and TypeScript; MongoDB integration is pending
- `docs/API.md`: frontend/backend interface reference
- `.github/`: PR template and automated checks

## Local setup

Use Node.js 24, as specified in `.nvmrc`. Clone the repository once; use `git pull` for later updates. Start from the repository root in each terminal.

Start the API:

```bash
cd server
cp .env.example .env
npm ci
npm run dev
```

Check <http://localhost:4000/api/health>. It should return `{"status":"ok"}`.

In another terminal, start the frontend:

```bash
cd client
cp .env.example .env.local
npm ci
npm run dev
```

Open <http://localhost:3000> and choose **Open Kambaz**. Make sure ports 3000 and 4000 are available.

The client environment file must set `NEXT_PUBLIC_HTTP_SERVER=http://localhost:4000`. Restart the client after changing it. Until the backend endpoints are implemented, account/course/quiz requests will fail even when the health check succeeds.

## Verification

Run from the repository root:

```bash
npm --prefix client run lint
npm --prefix client run build
npm --prefix server run typecheck
```

M1 frontend lint, production build, and server typecheck passed locally on 2026-12-03. All 11 date/sorting checks and 16 browser scenarios passed. The browser scenarios use intercepted API responses; real backend integration is still pending.

Once the M1 backend is ready, check these together:

- Register/sign in as faculty, create a course, and confirm the account and course survive a refresh and server restart.
- Sign in as a student, browse courses, enroll/unenroll, and confirm My Courses updates correctly after a refresh.
- Compare faculty and student quiz lists: unpublished quizzes stay faculty-only; a student sees only their own latest score, including a score of zero.
- Confirm unauthenticated and unauthorized requests return errors, and a genuinely empty quiz list shows the empty state.

GitHub Actions runs client lint/build and server typecheck for PRs into `main` and pushes to `main`. Check the actual PR results before merging. The workflow does not deploy the application.

## Working together

Use the [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow): feature branch → PR → teammate review → merge to `main`.

For this handoff, push `feature/quiz-list` and open a PR into `main`. After review, checks, and merge, the backend teammate pulls `main` and starts a backend branch. Later increments follow the same cycle.

Start the next increment from a clean working tree, after the previous handoff has merged:

```bash
git status
git switch main
git pull --ff-only origin main
git switch -c feature/quiz-api
```

Use a new descriptive branch name for each increment. Finish or commit existing work before switching branches. Each PR should include the code, relevant interface changes, and a README handoff update. Keep environment files local and update `.env.example` when configuration changes.

At each handoff, replace **Current handoff** with the latest completed work, remaining dependencies, verification results, and the next owner/task; also update the milestone table. Link the PR for the completed increment. Previous handoffs remain in Git/PR history, so there is no separate push diary to maintain.
