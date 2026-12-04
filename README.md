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

## Current handoff: quiz management and editors

Updated: **2026-12-04**. Frontend handoff branch: [`feature/quiz-editors`](https://github.com/Tianze-Michael-Li/cs5610-final-project/tree/feature/quiz-editors), based on the M1 backend branch [`feature/quiz-api`](https://github.com/Tianze-Michael-Li/cs5610-final-project/tree/feature/quiz-api). This increment is ready for teammate review and the matching backend implementation.
The first frontend increment was merged in [PR #1](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/1).

### Completed

- Zhihao: A5 account/course pages, Faculty/Student UI, and the read-only quiz list with search, sorting, availability, and latest-score display.
- Tianze: MongoDB-backed accounts, sessions, course ownership, student enrollment, and the quiz-list API. Passwords are hashed; profile responses omit them.
- Retained Modules and Assignments endpoints support reads and faculty CRUD. The server checks ownership and enrollment on every course-content request.
- Backend tests cover HTTP responses, independent sessions, access rules, persistence, unpublished filtering, and each student's latest score, including zero.
- Frontend test examples cover sign-in/signup, quiz sorting and availability, role-specific rows, search, loading/empty states, and retrying a failed request.
- This frontend increment adds quiz creation controls and requests, a faculty context menu with edit/delete/publish/sort, and a Details summary page.
- The Details editor includes the required settings, dates, rich-text description, Save, Cancel, and Save and Publish.
- The Questions editor supports multiple choice, true/false, and fill in the blank. Questions have rich-text bodies, points, editable answers, and local save/cancel behavior. Quiz points are calculated from the questions.

### Next — Tianze

Review the proposed authoring contract in [docs/API.md](docs/API.md), then implement quiz create/read/update/delete and faculty question reads. The frontend submits settings, the ordered question list, and publish state in one save request. Validate the complete update before saving it, derive points/question count on the server, and enforce course ownership. A publish-only request must leave settings and questions unchanged.

| Endpoint to implement | Frontend behavior it enables |
| --- | --- |
| `POST /api/courses/:cid/quizzes` | Create an unpublished New Quiz with no questions, then open the editor |
| `GET /api/quizzes/:qid` | Load the Details summary and saved settings |
| `GET /api/quizzes/:qid/questions` | Load the owning faculty member's saved questions and answer keys |
| `PUT /api/quizzes/:qid` | Save settings and the ordered question list together, or change only publication state |
| `DELETE /api/quizzes/:qid` | Remove the quiz and its related questions/attempts |

The new endpoints are not implemented in the current server. Frontend authoring checks use controlled API responses; they do not establish real database persistence. After the endpoints are ready, both teammates check create/edit/cancel/publish/delete with the real API and update this handoff.

Before handing back to the frontend, verify that saved settings/questions survive refresh and API/database restart, Cancel leaves saved data unchanged, draft Save does not publish, and Save and Publish updates the list. Test with a second faculty member and an enrolled student: only the course owner can author, and student responses must omit access codes and correct answers. Record commands/results and update this handoff and the API document in the backend PR.

### Remaining frontend work

Faculty preview, student quiz taking, attempt limits, submitted answers, grading/results, and final deployment remain for the next increment. Preview and Take the Quiz buttons are currently disabled. M1 account/course flows continue to use the real backend.

| Increment | Scope | Current status |
| --- | --- | --- |
| 1 | A5 integration and read-only quiz list | M1 backend and frontend implemented; local review passed |
| 2 | Quiz management, Details, and three question editors | Frontend ready for backend handoff; authoring API and real integration pending |
| 3 | Faculty preview, student attempts, grading/results, attempt limits | Planned |

The People page still uses client state. Final deployment, landing-page team details, and the design/user document remain pending. These increments group related work; follow-up fixes can be reviewed separately as needed.

## Repository layout

- `client/`: Next.js, React, TypeScript, Tailwind CSS, and Zustand
- `server/`: Express, TypeScript, Mongoose, and MongoDB-backed sessions
- `docs/API.md`: implemented M1 interfaces and proposed authoring interfaces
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

The optional `seed` command adds demo accounts, courses, quizzes, and attempt scores for local testing. It keeps existing records. Newly created courses start with no quizzes.

| Username | Role | Password |
| --- | --- | --- |
| `faculty` | Faculty | `course-demo` |
| `faculty2` | Faculty | `course-demo` |
| `student` | Student | `course-demo` |
| `student2` | Student | `course-demo` |

Set `DEV_SEED_PASSWORD` before the first seed run to use a different password. Rerunning the seed adds missing demo records without updating existing ones. Use it only with a development database.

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
│   └── fixtures.ts       # Test accounts and courses created through the API
└── m1/
    ├── accounts.test.ts
    ├── courses.test.ts
    ├── enrollments.test.ts
    ├── modules.test.ts
    ├── assignments.test.ts
    ├── quiz-list.test.ts
    ├── persistence.test.ts
    └── http.test.ts
```

The 29 M1 integration tests use Supertest and session cookies. Each file starts a temporary MongoDB instance, clears its data before each case, and closes it afterward. Tests do not use the development database. The first run may download MongoDB.

Run a subset from the repository root:

```bash
npm --prefix server run test:m1
npm --prefix server run test:accounts
```

For any other individual file, run `npm exec -- tsx --test tests/m1/quiz-list.test.ts` from `server/`, replacing the filename as needed. `npm test` runs all `tests/m*/*.test.ts` files, so later milestones are included when their tests are added. Create M2–M4 directories as those features are implemented.

Frontend tests use the same milestone/feature layout:

```text
client/tests/
├── helpers/
│   ├── setup.ts          # DOM matchers and cleanup after each test
│   └── fixtures.ts       # Sample users and quiz data
└── m1/
    ├── accounts.test.tsx # Sign-in, errors, and signup roles
    ├── quiz-list.test.ts # Sorting and availability boundaries
    ├── quiz-row.test.tsx # Scores and role-specific display
    └── quiz-page.test.tsx # Search, sorting, loading, empty states, and retry
```

The 22 frontend tests use Vitest, React Testing Library, and jsdom, following the [Next.js testing guide](https://nextjs.org/docs/app/guides/testing/vitest). The installed versions support Node 24.10. Tests render components and interact through labels and buttons, with external calls mocked.

Use [quiz-row.test.tsx](client/tests/m1/quiz-row.test.tsx) as a component test example and [accounts.test.tsx](client/tests/m1/accounts.test.tsx) for form interactions. Keep assertions in each feature's test file; share setup and sample data through `helpers/`.

Run from the repository root:

```bash
npm --prefix client run test:m1
npm --prefix client run test:accounts
npm --prefix client run test:watch
```

The authoring tests are in `client/tests/m2/`. They cover list mutations, form settings, date conversion, rich-text cleanup, question editing, and complete save/cancel/error flows. Run them with `npm --prefix client test -- tests/m2` from the repository root, or `npm test -- tests/m2` from `client/`.

`npm test` in `client/` discovers `tests/m*/**/*.test.ts` and `*.test.tsx`. Add future milestone folders when their features are built. The current frontend examples cover accounts and quizzes; Dashboard, Modules, and Assignments do not yet have frontend functional tests.

Verified locally on 2026-12-03:

- All 29 backend tests, 22 frontend tests, server typecheck, client lint, and production build passed.
- Browser checks with the real API passed for faculty login, course creation/editing, module and assignment creation, and quiz lists.
- Student checks passed for login, course browsing, enrollment/unenrollment, published quizzes, and a latest score of zero.
- Sessions and saved data persisted after refreshing the browser and restarting the API and MongoDB.

Local review on 2026-12-04:

- All 63 frontend tests and 29 backend tests passed, along with client lint/build and server typecheck.
- Six browser scenarios used the real M1 Express API, sessions, and an isolated temporary MongoDB: faculty login/course creation/refresh and student enrollment, published quizzes, zero scores, and unenrollment permissions.
- Eleven authoring browser scenarios used intercepted M2 endpoints: rich-text formatting, three question types, aggregate saves, cancel, failed save/publish/delete and retry, student restrictions, and mobile layout. No page runtime errors were recorded.
- The authoring backend is still pending. These frontend checks do not establish database persistence for the new quiz editors.

GitHub Actions runs client tests/lint/build and server typecheck/tests for all PRs, including PRs targeting an integration branch, and for pushes to `main`. Check the actual PR results before merging. The workflow does not deploy.

## Implementation references

The server follows the course's [Chapter 5 routes](https://kambaz.dev/2026/fall/webdev/book/ch5) and [Chapter 6 schema/model/DAO structure](https://kambaz.dev/2026/fall/webdev/book/ch6). Project-specific changes add role/ownership checks, hashed passwords, MongoDB session storage, and the quiz-list contract. Date-only fields remain strings to match the existing frontend forms; quiz timestamps use MongoDB dates.

## Working together

Use the [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow): feature branch → PR → teammate review → merge to `main`.

The M1 backend and test setup are on `feature/quiz-api`. Because that work has not yet merged into `main`, the frontend handoff PR targets `feature/quiz-api` so its diff contains this increment's frontend and documentation changes. Once the backend branch has merged, retarget any still-open frontend PR to `main` and resolve relevant changes before merging. Neither handoff automatically completes the authoring backend or deploys the application.

Start the next increment from a clean working tree, after the previous handoff has merged:

```bash
git status
git switch main
git pull --ff-only origin main
git switch -c feature/quiz-management
```

Use a feature branch for each milestone. Include code, tests, API changes, and the README handoff update in the PR. Keep environment files local; update `.env.example` when configuration changes.

At each handoff, update **Current handoff** and the milestone table with completed work, pending dependencies, test results, and the next task. Link the relevant PR.
