# CS5610 Final Project

Kambaz Quizzes for CS5610 Web Development.

We are extending Kambaz with faculty quiz management and student quiz attempts, using a Next.js client, an Express API, and MongoDB.

Requirements: [Kambaz Quizzes](https://kambaz.dev/2026/fall/webdev/project/quizzes) · [Common deliverables](https://kambaz.dev/2026/fall/webdev/project)

## Team

| Member | GitHub | Main responsibility |
| --- | --- | --- |
| Zhihao Qian | [zqian3-n](https://github.com/zqian3-n) | Frontend: pages, client state, API integration, frontend tests |
| Tianze Li | [Tianze-Michael-Li](https://github.com/Tianze-Michael-Li) | Backend: API, MongoDB, sessions and permissions, backend tests and deployment |

We agree on each milestone's scope and API before implementation. Record endpoints, data fields, permissions, and error responses in [docs/API.md](docs/API.md). Each author tests their own changes; both teammates review PRs and check the frontend/backend flow together.

## Current handoff: M2/M3 backend → review

Updated: **2026-12-04**. The M1 backend and M2/M3 frontend are merged into `main` through [PR #4](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/4) and [PR #3](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/3). The matching M2/M3 backend is implemented and tested on `feature/quiz-authoring-api`, awaiting teammate review.
The M1 frontend was merged in [PR #1](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/1).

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

### Implemented M2/M3 API

The frontend contract in [docs/API.md](docs/API.md) is unchanged. Settings, the ordered question list, and publication state save together. A publish-only request leaves settings and questions unchanged.

| Endpoint | Frontend behavior |
| --- | --- |
| `POST /api/courses/:cid/quizzes` | Create an unpublished New Quiz with no questions, then open the editor |
| `GET /api/quizzes/:qid` | Load the Details summary and saved settings |
| `GET /api/quizzes/:qid/questions` | Load the owning faculty member's saved questions and answer keys |
| `PUT /api/quizzes/:qid` | Save settings and the ordered question list together, or change only publication state |
| `DELETE /api/quizzes/:qid` | Remove the quiz and its related questions/attempts |

Ten browser scenarios passed against the real local API and MongoDB: creation, settings and three question types, refresh, question/quiz cancellation, draft restrictions, Save and Publish, student details, list publication toggles, expired-session save/retry, and confirmed deletion. No frontend source changes were needed.

### Next — review, then M4

Tianze will open a backend PR targeting `main`. Zhihao should rerun the checks and review the real authoring flow before merging. Then agree on the preview, student question delivery, attempt/submission, and grading API in `docs/API.md` before starting M4.

### Remaining M4 work

Faculty preview, student quiz taking, attempt limits, submitted answers, and grading/results still need frontend and backend implementation in M4. Preview and Take the Quiz buttons are currently disabled. M1 account/course flows continue to use the real backend.

| Milestone | Scope | Current status |
| --- | --- | --- |
| M1 | A5 integration and read-only quiz list | Frontend and backend merged into main; checks passed |
| M2 | Quiz management and Details editor | Frontend merged; backend and real integration verified locally, awaiting PR/review |
| M3 | Questions editor: multiple choice, true/false, fill in the blank | Frontend merged; backend and real integration verified locally, awaiting PR/review |
| M4 | Faculty preview, student attempts, grading/results, attempt limits | Planned |

The People page still uses client state. Final deployment, landing-page team details, and the design/user document remain pending. M2 and M3 were implemented together; their tests remain in `client/tests/m2/` and `server/tests/m2/`.

## Repository layout

- `client/`: Next.js, React, TypeScript, Tailwind CSS, and Zustand
- `server/`: Express, TypeScript, Mongoose, and MongoDB-backed sessions
- `docs/API.md`: implemented M1–M3 interfaces; pending M4 decisions
- `.github/`: PR template and automated checks

## Local setup

Use Node.js 24, as specified in `.nvmrc`. The commands below start from the repository root. Copy the environment examples only on first setup; keep existing local settings on later runs.

```bash
npm --prefix server ci
npm --prefix client ci
cp server/.env.example server/.env
cp client/.env.example client/.env.local
```

Set `SESSION_SECRET` in `server/.env` to a random value (generate one with `openssl rand -hex 32`). Keep `MONGO_CONNECTION_STRING=mongodb://127.0.0.1:27017/kambaz_quizzes` for the local database and `NEXT_PUBLIC_HTTP_SERVER=http://localhost:4000` in the client environment file.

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

Frontend unit/component tests mock API responses, routing, and account context. Backend integration tests use MongoDB and session cookies. Check real navigation, frontend/backend integration, and layout in the browser as well; lint and build do not test these flows.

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
│   └── quizzes.ts        # Three question types and a quiz fixture
├── m1/
│   ├── accounts.test.ts
│   ├── courses.test.ts
│   ├── enrollments.test.ts
│   ├── modules.test.ts
│   ├── assignments.test.ts
│   ├── quiz-list.test.ts
│   ├── persistence.test.ts
│   └── http.test.ts
└── m2/
    ├── quiz-crud.test.ts
    ├── quiz-settings.test.ts
    ├── questions.test.ts
    ├── permissions.test.ts
    ├── rich-text.test.ts
    ├── persistence.test.ts
    └── seed.test.ts
```

The 52 integration tests (29 for M1, 23 for M2/M3) use Supertest and session cookies. Each file starts a temporary MongoDB instance, clears its data before each case, and closes it afterward. M2/M3 persistence tests also stop and restart MongoDB using the same database files. Tests do not use the development database. The first run may download MongoDB.

Run a subset from the repository root:

```bash
npm --prefix server run test:m1
npm --prefix server run test:m2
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
│   ├── quiz-list.test.ts # Sorting and availability boundaries
│   ├── quiz-row.test.tsx # Scores and role-specific display
│   └── quiz-page.test.tsx # Search, sorting, loading, empty states, and retry
└── m2/
    ├── details-form.test.tsx
    ├── editor-dates.test.ts
    ├── questions.test.tsx
    ├── quiz-api.test.ts
    ├── quiz-editor.test.tsx
    ├── quiz-management.test.tsx
    └── rich-text.test.tsx
```

The 63 frontend tests (22 for M1, 41 for M2/M3) use Vitest, React Testing Library, and jsdom, following the [Next.js testing guide](https://nextjs.org/docs/app/guides/testing/vitest). The installed versions support Node 24.10. Tests render components and interact through labels and buttons, with external calls mocked.

Use [quiz-row.test.tsx](client/tests/m1/quiz-row.test.tsx) as a component test example and [accounts.test.tsx](client/tests/m1/accounts.test.tsx) for form interactions. Keep assertions in each feature's test file; share setup and sample data through `helpers/`.

Run from the repository root:

```bash
npm --prefix client run test:m1
npm --prefix client run test:accounts
npm --prefix client run test:watch
```

The M2/M3 frontend tests are in `client/tests/m2/`. They cover list mutations, form settings, date conversion, rich-text cleanup, question editing, and complete save/cancel/error flows. Run them with `npm --prefix client test -- tests/m2` from the repository root, or `npm test -- tests/m2` from `client/`.

`npm test` in `client/` discovers `tests/m*/**/*.test.ts` and `*.test.tsx`. Add future milestone folders when their features are built. The current frontend examples cover accounts and quizzes; Dashboard, Modules, and Assignments do not yet have frontend functional tests.

Verified locally on 2026-12-04:

- All 52 backend tests and 63 frontend tests passed, along with server typecheck, client lint, and production build.
- Ten authoring browser scenarios used the real API and local development MongoDB, with independent faculty/student sessions. They covered the flow listed in the handoff above; temporary browser-test quizzes were deleted afterward. No page runtime errors were recorded.
- Backend tests verified other-faculty restrictions, student data isolation, invalid-save atomicity, and persistence after API and MongoDB restarts. Student responses excluded access codes and answer keys.
- The earlier M1 browser review covered course creation/editing, Modules and Assignments, student enrollment/unenrollment, published lists, and zero scores. The M1 automated suite still passes.

GitHub Actions runs client tests/lint/build and server typecheck/tests for all PRs, including PRs targeting an integration branch, and for pushes to `main`. Check the actual PR results before merging. The workflow does not deploy.

## Implementation references

The server follows the course's [Chapter 5 routes](https://kambaz.dev/2026/fall/webdev/book/ch5) and [Chapter 6 schema/model/DAO structure](https://kambaz.dev/2026/fall/webdev/book/ch6). Project-specific changes add role/ownership checks, hashed passwords, MongoDB session storage, and quiz authoring. Questions are embedded in the quiz document so a complete editor save uses one MongoDB update. Date-only profile/assignment fields remain strings to match existing forms; quiz timestamps use MongoDB dates.

## Working together

Use the [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow): feature branch → PR → teammate review → merge to `main`.

Start each feature branch from the latest `main` after its dependencies have merged. Test your changes, push the feature branch, and open a PR targeting `main`. After teammate review and CI pass, merge the PR and sync both local copies of `main`.

Start M4 from a clean working tree, after the M2/M3 backend has merged:

```bash
git status
git switch main
git pull --ff-only origin main
git switch -c feature/quiz-attempts
```

Use a feature branch for each handoff; related milestones may share one PR. Include code, tests, API changes, and the README handoff update in the PR. Keep environment files local; update `.env.example` when configuration changes.

At each handoff, update **Current handoff** and the milestone table with completed work, pending dependencies, test results, and the next task. Link the relevant PR.
