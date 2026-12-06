# CS5610 Final Project

Kambaz Quizzes for CS5610 Web Development.

We are extending Kambaz with faculty quiz management and student quiz attempts, using a Next.js client, an Express API, and MongoDB.

Requirements: [Kambaz Quizzes](https://kambaz.dev/2026/fall/webdev/project/quizzes) · [Common deliverables](https://kambaz.dev/2026/fall/webdev/project)

For the project design and faculty/student instructions, see the [Design and User Guide](docs/PROJECT_GUIDE.md).

## Live application

- [Client](https://cs5610-final-project.vercel.app/)
- [API](https://cs5610-final-project-api.onrender.com) · [Health check](https://cs5610-final-project-api.onrender.com/api/health)

The client runs on Vercel, the API on Render, and the database on MongoDB Atlas. Sign up with the Faculty or Student role to try the application. Temporary verification accounts and courses have been removed.

The free Render service sleeps when idle. Before a demo, open the health check and wait for `{"status":"ok"}` before using the client.

## Team

| Member | GitHub | Main responsibility |
| --- | --- | --- |
| Zhihao Qian | [zqian3-n](https://github.com/zqian3-n) | Frontend: pages, client state, API integration, frontend tests |
| Tianze Li | [Tianze-Michael-Li](https://github.com/Tianze-Michael-Li) | Backend: API, MongoDB, sessions and permissions, backend tests and deployment |

We agree on each milestone's scope and API before implementation. Record endpoints, data fields, permissions, and error responses in [docs/API.md](docs/API.md). Each author tests their own changes; both teammates review PRs and check the frontend/backend flow together.

## Current status: M1–M4 implemented

Updated **2026-12-06**. M1–M3 are on `main`. The M1 backend and M2/M3 frontend merged through [PR #4](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/4) and [PR #3](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/3). The matching quiz authoring API merged through [PR #5](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/5).
The M1 frontend was merged in [PR #1](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/1).
The M4 frontend merged in [PR #6](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/6). Its matching backend is implemented and has passed local and live integration checks.

The latest login changes support separate accounts in ordinary browser tabs. They have passed local checks but have not been deployed yet.

### Frontend baseline (PR #6)

PR #6 added faculty preview and the student pages for taking a quiz and reviewing the latest result, together with these fixes:

- In the M3 editor, **+ New Question** opened the form right away. It now adds a multiple-choice card at the bottom. Click **Edit** when you're ready to fill it in.
- The M1 quiz list and M2 Details page used the current quiz total for old scores. If a teacher changed the total from 10 to 20, an old 8/10 showed up as 8/20. Both pages now show just the saved score of 8.
- In the new student page, the quiz instructions disappeared when the attempt started. They now stay above the questions, with the same formatting as in faculty preview.

### Completed

- Zhihao: A5 account/course pages, Faculty/Student UI, and the read-only quiz list with search, sorting, availability, and latest-score display.
- Tianze: MongoDB-backed accounts, sessions, course ownership, student enrollment, and the quiz-list API. Passwords are hashed; profile responses omit them.
- Retained Modules and Assignments endpoints support reads and faculty CRUD. The server checks ownership and enrollment on every course-content request.
- Backend tests cover HTTP responses, independent sessions, access rules, persistence, unpublished filtering, and each student's latest score, including zero.
- Frontend test examples cover sign-in/signup, quiz sorting and availability, role-specific rows, search, loading/empty states, and retrying a failed request.
- The M2 frontend adds quiz creation controls and requests, a faculty context menu with edit/delete/publish/sort, and a Details summary page.
- The Details editor includes the required settings, dates, rich-text description, Save, Cancel, and Save and Publish.
- The M3 Questions editor supports multiple choice, true/false, and fill in the blank. Questions have rich-text bodies, points, and editable answers. Individual question Save/Cancel works on the local draft; Quiz Save persists the questions to MongoDB. Quiz points are calculated from the questions.
- Tianze: quiz creation, details, update/delete, and faculty question reads now use MongoDB. Settings and embedded questions save in one document update after validation; points and question count come from the saved questions.
- Authoring endpoints enforce course ownership, sanitize rich text, and keep answer keys and access codes out of student responses. Backend M2/M3 tests cover all five endpoints, invalid saves, permissions, deletion, and API/database restarts.
- Tianze: the M4 API now starts/resumes attempts, grades all three question types, and saves each student's answers and score. It enforces access codes, availability, deadlines and attempt limits, with stable question snapshots and one-time submission. The client reloads the saved result after an expired submission.

### Implemented M2/M3 API

The quiz fields and save payloads in [docs/API.md](docs/API.md) are unchanged. Settings, the ordered question list, and publication state save together. A publish-only request leaves settings and questions unchanged.

| Endpoint | Frontend behavior |
| --- | --- |
| `POST /api/courses/:cid/quizzes` | Create an unpublished New Quiz with no questions, then open the editor |
| `GET /api/quizzes/:qid` | Load the Details summary and saved settings |
| `GET /api/quizzes/:qid/questions` | Load the owning faculty member's saved questions and answer keys |
| `PUT /api/quizzes/:qid` | Save settings and the ordered question list together, or change only publication state |
| `DELETE /api/quizzes/:qid` | Remove the quiz and its related questions/attempts |

Ten browser scenarios passed against the real local API and MongoDB: creation, settings and three question types, refresh, question/quiz cancellation, draft restrictions, Save and Publish, student details, list publication toggles, expired-session save/retry, and confirmed deletion. No frontend source changes were needed.

### M4 frontend and backend handoff

- **Faculty preview.** From quiz Details, choose **Preview** to answer the saved questions, check the score and see which answers were wrong. **Edit Quiz** opens the Questions tab. Preview reads the existing authoring API and never creates a student attempt.
- **Student flow.** From a published quiz, a student can start or resume an attempt, answer three question types, submit, and revisit the latest score, submission time and answers. The page shows any access-code prompt, time limit and remaining attempt eligibility returned by the API.
- **Backend.** The [M4 attempt endpoints](docs/API.md#student-attempts-m4) use the signed-in student, store snapshots and submitted answers in MongoDB, and supply the existing quiz-list score. Older score-only records remain readable and count toward the attempt limit. The API document explains timeout handling and the five-second delivery allowance.
- **Live verification.** Seventeen API scenario groups passed against the deployed API and Atlas database. Chrome checks covered faculty editing and preview, enrollment, separate student results, refresh, retaking to the limit, access codes, and timed automatic submission. The temporary test data was removed afterward.

**Local verification on December 6**

- All 81 backend tests and 93 client tests passed, along with server typecheck, client ESLint and the production build on Node 24.
- M4 tests cover concurrent starts/submissions, three question types, invalid answers, permissions, zero scores, legacy records, fixed snapshots, visibility rules, deadlines, and API/MongoDB restarts. The 26 M4 backend cases are grouped by feature in `server/tests/m4/`.
- Chrome checks used the local production build, real API and a separate MongoDB database. Four ordinary tabs kept two faculty and two student accounts independent during signup, signin, signout and refresh. Checks also covered course ownership, enrollment, quiz editing, preview, sorting, publication, availability, grading, attempt limits, answer locking and automatic submission. Demo accounts and quizzes remain available locally.

| Milestone | Scope | Current status |
| --- | --- | --- |
| M1 | A5 integration and read-only quiz list | Frontend and backend merged into main; checks passed |
| M2 | Quiz management and Details editor | Frontend and backend merged into main; authoring flow verified locally |
| M3 | Questions editor: multiple choice, true/false, fill in the blank | Frontend and backend merged into main; all three question types verified locally |
| M4 | Faculty preview, student attempts, grading/results, attempt limits | Frontend and backend implemented; local and live integration checks passed |

The landing page lists both team members and their course section. The People page still uses client state. The design and user document is in [docs/PROJECT_GUIDE.md](docs/PROJECT_GUIDE.md). M2 and M3 were implemented together; their frontend tests remain in `client/tests/m2/`. Backend tests are separated into `server/tests/m2/` and `server/tests/m3/` by feature.

## Repository layout

- `client/`: Next.js, React, TypeScript, Tailwind CSS, and Zustand
- `server/`: Express, TypeScript, Mongoose, and MongoDB-backed sessions
- `docs/API.md`: implemented M1–M4 interfaces and attempt rules
- `docs/PROJECT_GUIDE.md`: project design and faculty/student instructions
- `.github/`: PR template and automated checks

## Local setup

Use Node.js 24, as specified in `.nvmrc`. The commands below start from the repository root. Copy the environment examples only on first setup; keep existing local settings on later runs.

```bash
npm --prefix server ci
npm --prefix client ci
cp server/.env.example server/.env
cp client/.env.example client/.env.local
```

Set `MONGO_CONNECTION_STRING=mongodb://127.0.0.1:27017/kambaz_quizzes` and `CLIENT_URL=http://localhost:3000` in `server/.env`, and `NEXT_PUBLIC_HTTP_SERVER=http://localhost:4000` in `client/.env.local`. The server no longer reads `SESSION_SECRET`.

Start the local database in one terminal:

```bash
cd server
npm run db
```

This starts a local MongoDB process through `mongodb-memory-server` at `127.0.0.1:27017`. Data is saved in the ignored `server/.data/mongo` directory between restarts. If you already run MongoDB, set its connection string and skip this command.

Start the API in another terminal:

```bash
cd server
npm run seed
npm run dev
```

The optional `seed` command adds demo accounts, courses, quizzes with questions, and attempt scores for local testing. Seeded scores demonstrate the quiz list; they are not produced by a grading endpoint. Newly created courses start with no quizzes.

| Username | Role | Password |
| --- | --- | --- |
| `faculty` | Faculty | `course-demo` |
| `faculty2` | Faculty | `course-demo` |
| `student` | Student | `course-demo` |
| `student2` | Student | `course-demo` |

Set `DEV_SEED_PASSWORD` before the first seed run to use a different password. Rerunning the seed keeps existing edits and adds missing demo records. It also fills in missing question arrays on the four original M1 demo quizzes, preserving any saved questions or explicitly empty arrays. Each demo quiz starts with two five-point questions. Use the seed only with a development database.

Start the frontend in a third terminal:

```bash
cd client
npm run dev
```

Open <http://localhost:3000/account/signin>. The health endpoint is <http://localhost:4000/api/health>. Stop each process with Ctrl+C. Restart the client after changing its environment file.

To use different accounts in one browser, open separate tabs and sign in in each tab. Signup and signin return `{ user, token }`. The client keeps the token in that tab's `sessionStorage` and sends it in the `Authorization: Bearer <token>` header. MongoDB stores a hash of the token with a 24-hour expiry. Refreshing keeps the tab's login; signing out revokes only that login session.

## Testing expectations

| Owner | Checks before handing off a change |
| --- | --- |
| Zhihao — frontend | Test navigation, forms, state updates, role-specific controls, and loading/empty/error states affected by the change. Use mock API responses while endpoints are unavailable, and run client tests, lint, and build. |
| Tianze — backend | Test changed endpoints with sessions and a separate test database: successful requests, invalid input, ownership/role restrictions, user-data isolation, and persistence. Run server typecheck and integration tests. |
| Both — integration | Connect the real client and API. Walk through the changed flow as faculty and student, including refresh and relevant failure cases. Check that the displayed result matches the saved data. |

- Include tests and fixtures in the feature's PR. Add a regression test for logic fixes; document manual checks for visual changes.
- List test commands, results, and any untested behavior in the PR. For manual checks, include the account role, steps, and result. State whether the API was mocked or real.
- The reviewer reruns the relevant checks before merging. Frontend work may use mocks while an endpoint is pending; test against the real API before marking the integrated feature complete.
- Keep credentials, local databases, and generated test output out of Git.

Frontend unit/component tests mock API responses, routing, and account context. Backend integration tests use MongoDB and bearer tokens. Check real navigation, frontend/backend integration, and layout in the browser as well; lint and build do not test these flows.

## Verification

Run from the repository root:

```bash
npm --prefix server run typecheck
npm --prefix server test
npm --prefix client test
npm --prefix client run lint
npm --prefix client run build
```

Backend tests are grouped by milestone, then by feature:

```text
server/tests/
├── helpers/
│   ├── setup.ts          # Test app/database lifecycle and restart helper
│   ├── fixtures.ts       # Test accounts and courses created through the API
│   ├── quizzes.ts        # Three question types and a quiz fixture
│   └── attempts.ts       # Published quiz, enrolled student and answer fixture
├── m1/
│   ├── accounts.test.ts
│   ├── tab-sessions.test.ts
│   ├── courses.test.ts
│   ├── enrollments.test.ts
│   ├── modules.test.ts
│   ├── assignments.test.ts
│   ├── quiz-list.test.ts
│   ├── persistence.test.ts
│   └── http.test.ts
├── m2/
│   ├── quiz-crud.test.ts
│   ├── quiz-settings.test.ts
│   └── permissions.test.ts
├── m3/
│   ├── questions.test.ts
│   ├── rich-text.test.ts
│   ├── persistence.test.ts
│   └── seed.test.ts
└── m4/
    ├── status.test.ts
    ├── start.test.ts
    ├── grading.test.ts
    ├── submit.test.ts
    ├── permissions.test.ts
    ├── availability.test.ts
    └── persistence.test.ts
```

M2 covers quiz CRUD, settings and shared authoring permissions. M3 covers question editing, rich text, combined settings/question saves across restarts, and demo question initialization.

There are 81 backend tests: 32 for M1, 13 for M2, 10 for M3, and 26 for M4. HTTP tests use Supertest with bearer tokens; the grading unit tests need no database. Each integration test file starts a temporary MongoDB instance, clears its data before each case, and closes it afterward. Persistence tests also stop and restart MongoDB using the same database files. Tests do not use the development database. The first run may download MongoDB.

Run a subset from the repository root:

```bash
npm --prefix server run test:m1
npm --prefix server run test:m2
npm --prefix server run test:m3
npm --prefix server run test:m4
npm --prefix server run test:accounts
```

For any other individual file, run `npm exec -- tsx --test tests/m1/quiz-list.test.ts` from `server/`, replacing the filename as needed. `npm test` runs all `tests/m*/*.test.ts` files, so later milestones are included when their tests are added. Add milestone directories as those features are implemented.

Frontend tests use the same milestone/feature layout:

```text
client/tests/
├── helpers/
│   ├── setup.ts          # DOM matchers and cleanup after each test
│   └── fixtures.ts       # Sample users and quiz data
├── m1/
│   ├── accounts.test.tsx # Sign-in, errors, and signup roles
│   ├── tab-sessions.test.ts # Per-tab tokens and independent signout
│   ├── session-view.test.tsx # Clear page state when the account changes
│   ├── quiz-list.test.ts # Sorting and availability boundaries
│   ├── quiz-row.test.tsx # Scores and role-specific display
│   └── quiz-page.test.tsx # Search, sorting, loading, empty states, and retry
├── m2/
│   ├── details-form.test.tsx
│   ├── editor-dates.test.ts
│   ├── questions.test.tsx
│   ├── quiz-api.test.ts
│   ├── quiz-editor.test.tsx
│   ├── quiz-management.test.tsx
│   └── rich-text.test.tsx
└── m4/
    ├── attempt-api.test.ts
    ├── attempt-form.test.tsx
    ├── faculty-preview.test.tsx
    └── student-attempt.test.tsx
```

The frontend tests use Vitest, React Testing Library, and jsdom, following the [Next.js testing guide](https://nextjs.org/docs/app/guides/testing/vitest). The installed versions support Node 24.10. Tests render components and interact through labels and buttons, with external calls mocked.

Use [quiz-row.test.tsx](client/tests/m1/quiz-row.test.tsx) as a component test example and [accounts.test.tsx](client/tests/m1/accounts.test.tsx) for form interactions. Keep assertions in each feature's test file; share setup and sample data through `helpers/`.

Run from the repository root:

```bash
npm --prefix client run test:m1
npm --prefix client run test:accounts
npm --prefix client run test:watch
```

The M2/M3 frontend tests are in `client/tests/m2/`. They cover list mutations, form settings, date conversion, rich-text cleanup, question editing, and complete save/cancel/error flows. Run them with `npm --prefix client test -- tests/m2` from the repository root, or `npm test -- tests/m2` from `client/`.

`npm test` in `client/` discovers `tests/m*/**/*.test.ts` and `*.test.tsx`. Add future milestone folders when their features are built. The current frontend examples cover accounts and quizzes; Dashboard, Modules, and Assignments do not yet have frontend functional tests.

Verified locally on 2026-12-06:

- All 81 backend tests and 93 frontend tests passed, along with server typecheck, client lint, and production build.
- Browser checks used the real API and local MongoDB, as described in the handoff above. Quiz deletion was checked through component interactions and the real API. Earlier authoring browser checks covered ten scenarios on December 4.
- Backend tests verified other-faculty restrictions, student data isolation, invalid-save atomicity, and persistence after API and MongoDB restarts. Student responses excluded access codes and answer keys.
- The earlier M1 browser review covered course creation/editing, Modules and Assignments, student enrollment/unenrollment, published lists, and zero scores. The M1 automated suite still passes.

GitHub Actions runs client tests/lint/build and server typecheck/tests for all PRs, including PRs targeting an integration branch, and for pushes to `main`. Check the actual PR results before merging. The workflow does not deploy.

## Implementation references

The server follows the course's [Chapter 5 routes](https://kambaz.dev/2026/fall/webdev/book/ch5) and [Chapter 6 schema/model/DAO structure](https://kambaz.dev/2026/fall/webdev/book/ch6). Project-specific changes add role/ownership checks, hashed passwords, MongoDB session storage, and quiz authoring. Questions are embedded in the quiz document so a complete editor save uses one MongoDB update. Date-only profile/assignment fields remain strings to match existing forms; quiz timestamps use MongoDB dates.

## Working together

Use the [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow): feature branch → PR → teammate review → merge to `main`.

Start each feature branch from the latest `main` after its dependencies have merged. Test your changes, push the feature branch, and open a PR targeting `main`. After teammate review and CI pass, merge the PR and sync both local copies of `main`.

The M4 backend branch starts from a clean working tree after the frontend PR #6 has merged:

```bash
git status
git switch main
git pull --ff-only origin main
git switch -c feature/quiz-attempts-api
```

Use a feature branch for each handoff; related milestones may share one PR. Include code, tests, API changes, and the README handoff update in the PR. Keep environment files local; update `.env.example` when configuration changes.

At each handoff, update **Current handoff** and the milestone table with completed work, pending dependencies, test results, and the next task. Link the relevant PR.
