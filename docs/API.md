# API reference

This reference describes the current local implementation of M1–M4. Accounts, courses, enrollments, modules, assignments, quizzes with embedded questions, attempts, and login sessions are stored in MongoDB.

## Connection and sessions

- Client: `http://localhost:3000`; API: `http://localhost:4000`.
- Set `NEXT_PUBLIC_HTTP_SERVER` in `client/.env.local` to the API origin; the client falls back to `http://localhost:4000` for local development. Restart or rebuild the client after changing this value.
- Authenticated requests send `Authorization: Bearer <token>`. The client stores the login token in each tab's `sessionStorage`; the shared HTTP client adds the header to requests.
- Sessions expire 24 hours after login. MongoDB's `auth_sessions` collection stores the token's SHA-256 hash, user ID, and expiry time. The server checks the session on each authenticated request.
- Set `CLIENT_URL` to the frontend origin for CORS. The server no longer reads `SESSION_SECRET`.
- Use JSON request/response bodies. Signup and signin return `{ user, token }`; other user/course/quiz responses return objects directly, and list responses are arrays.
- IDs in responses are strings. Derive the current user and permissions from the server session.

| Status | Meaning |
| --- | --- |
| `200` / `201` | Successful read, update, or creation with the documented body |
| `200` / `204` | Successful sign-out, deletion, or enrollment change; body is unused |
| `400` | Invalid input |
| `401` | Missing/expired session or invalid sign-in credentials |
| `403` | Signed in, but not permitted to perform this operation |
| `404` | Resource does not exist |
| `409` | Conflict, such as an existing username |
| `410` | An attempt expired before its first submission arrived; its unanswered result has been saved |

Suggested error body: `{ "message": "A useful error message" }`. The current frontend primarily uses HTTP status and its own error text. Do not return `200 []` for a failed or unauthorized request.

## Health

`GET /api/health` is already implemented:

```json
{ "status": "ok" }
```

## Accounts

| Method | Path | Request | Successful response |
| --- | --- | --- | --- |
| `POST` | `/api/users/signup` | `{ username, password, role }` | `201`: `{ user: User, token: string }` |
| `POST` | `/api/users/signin` | `{ username, password }` | `200`: `{ user: User, token: string }` |
| `GET` | `/api/users/profile` | None | Current session's User |
| `PUT` | `/api/users/:id` | Updated profile fields | Updated User |
| `POST` | `/api/users/signout` | None; current token in the Authorization header | `204`: revoke that login session; no response body |

Sign-up sends `role: "FACULTY"` or `"STUDENT"`. Return the stored role; the frontend uses the server response to decide which UI to show. A signed-out profile request must return `401`, rather than `200 null`.

Each successful signup or signin creates a new token. Signing in in one tab does not replace another tab's session. Signout revokes only the supplied token, including when the same account has other active logins. Signout also returns `204` when no valid token is supplied; protected endpoints return `401` for missing, invalid, or expired tokens.

The client validates `_id`, `username`, and `role`. Return the remaining profile fields as well so the existing forms have consistent values:

```ts
type User = {
  _id: string;
  username: string;
  role: "FACULTY" | "STUDENT" | "TA" | "ADMIN" | "USER";
  firstName: string;
  lastName: string;
  email: string;
  loginId: string;
  section: string;
  lastActivity: string;
  totalActivity: string;
  dob?: string; // YYYY-MM-DD
};
```

Unused profile strings are `""`. Passwords are hashed with bcrypt and never returned. Only Faculty and Student registration is supported; the other roles above remain in the inherited frontend type. A user can update their own username, password, first/last name, email, date of birth, login ID, and section. Blank passwords preserve the current password. `_id`, `role`, and activity fields are ignored on profile updates. Username conflicts return `409`; password inputs must contain 1–72 bytes.

Frontend reference: `client/app/(kambaz)/account/client.ts` and `AccountContext.tsx`.

## Courses and enrollment

| Method | Path | Request | Successful response / behavior |
| --- | --- | --- | --- |
| `GET` | `/api/courses` | None | Browseable Course array |
| `GET` | `/api/users/current/courses` | None | Faculty: own courses; student: enrolled courses |
| `POST` | `/api/users/current/courses` | Course fields | Created Course; associate it with the current faculty member |
| `PUT` | `/api/courses/:id` | Course fields | Updated Course; owning faculty only |
| `DELETE` | `/api/courses/:id` | None | Delete the course; owning faculty only; body unused |
| `POST` | `/api/users/current/courses/:cid` | None | Enroll the current student; body unused |
| `DELETE` | `/api/users/current/courses/:cid` | None | Unenroll the current student; body unused |

```ts
type Course = {
  _id: string;
  name: string;
  number: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  department: string;
  credits: number;
  description: string;
  image: string; // client asset path, e.g. /images/reactjs.jpg; may be empty
  owner: string; // set from the faculty session, never accepted from request bodies
};
```

The create form currently sends `_id: "0"` as a placeholder. Generate a real ID on the server and return the full saved Course. Persist the faculty/course relationship so the course remains in My Courses after refresh. Course updates also need to return the full saved object because the client replaces its local copy with that response.

Use local client image paths for M1. External image URLs would also need an agreed `next/image` remote-image configuration.

The frontend reconstructs its enrollment state from `/api/users/current/courses`; no separate enrollment-list endpoint is called. Faculty ownership is stored on the course; student enrollment is a separate collection. Repeated enrollment/unenrollment is idempotent. Only students can enroll, and the server always uses the session user. Deleting a course also removes its enrollments, modules, assignments, quizzes, and attempt summaries. Profile IDs, resource IDs, ownership, and course references cannot be reassigned through update bodies.

Frontend reference: `client/app/(kambaz)/courses/client.ts` and `store/coursesStore.ts`.

## Quiz list

`GET /api/courses/:cid/quizzes`

Return a `QuizListItem[]` directly. The frontend performs name search and sorting locally; it currently sends no search/sort query parameters.

```ts
type QuizListItem = {
  _id: string;
  course: string; // must match :cid
  title: string;
  published: boolean;
  points: number;
  questionCount: number;
  dueAt: string | null;
  availableAt: string | null;
  availableUntil: string | null;
  latestAttempt: {
    score: number;
    submittedAt: string;
  } | null;
};
```

For example, the response for `/api/courses/course-1/quizzes` could contain:

```json
[
  {
    "_id": "quiz-1",
    "course": "course-1",
    "title": "Week 1 Quiz",
    "published": true,
    "points": 10,
    "questionCount": 2,
    "dueAt": "2026-12-06T23:59:00-05:00",
    "availableAt": "2026-12-01T00:00:00-05:00",
    "availableUntil": "2026-12-07T00:00:00-05:00",
    "latestAttempt": null
  }
]
```

- Faculty can read all quizzes in their own course. Enrolled students can read only published quizzes. Check both role and course access on the server.
- `latestAttempt` belongs to the current student, never another student. Use `null` if there is no submitted attempt; a score of `0` is valid. Faculty list responses can use `null`.
- Return list metadata only; do not include correct answers or other students' attempts.
- Use ISO 8601 timestamps with a timezone, or `null` for an unset date. `submittedAt` is a timestamp when an attempt exists.
- The current list treats the availability window as `availableAt <= now < availableUntil`; a `null` boundary is unbounded. `dueAt` affects display and sorting, not the list's availability label.
- Return `200 []` for an empty list. The UI has dedicated `401` and `403` messages; `404` and other failures use its general error/retry state.

Frontend reference: `client/app/(kambaz)/courses/[cid]/quizzes/types.ts`, `client.ts`, and `list.ts`.

## Retained A5 screens

The reused Modules and Assignments pages use these implemented endpoints. Reads require course ownership or student enrollment; create/update/delete require the owning faculty member. Missing courses or content return `404`. Create returns `201` with the full object, update returns `200` with the full saved object, and delete returns `204`.

| Methods | Path |
| --- | --- |
| `GET`, `POST` | `/api/courses/:cid/modules` |
| `PUT`, `DELETE` | `/api/modules/:mid` |
| `GET`, `POST` | `/api/courses/:cid/assignments` |
| `PUT`, `DELETE` | `/api/assignments/:aid` |

The retained People page currently adds entries to frontend state only; there is no People API client yet.

## Local development data

Run `npm run seed` in `server/` after configuring the database. See README for accounts and startup commands. The four demo quizzes each start with two questions worth five points each. Rerunning the seed fills in missing question arrays on the original M1 demo records; existing edits, including an explicitly empty question list, are preserved. Authoring updates derive `questionCount` and `points` from the saved questions. Seeded scores demonstrate list behavior only; they are not produced by a grading endpoint.

## Authoring endpoints

These endpoints implement the frontend contract from [PR #3](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/3). The backend merged in [PR #5](https://github.com/Tianze-Michael-Li/cs5610-final-project/pull/5).

| Method | Path | Request | Response / permission |
| --- | --- | --- | --- |
| `POST` | `/api/courses/:cid/quizzes` | `{ "title": "New Quiz" }` | `201 QuizDetails`; owning faculty; create an unpublished quiz with no questions |
| `GET` | `/api/quizzes/:qid` | None | `200 QuizDetails`; owning faculty or enrolled student viewing a published quiz |
| `GET` | `/api/quizzes/:qid/questions` | None | `200 QuizQuestion[]`, ordered; owning faculty only |
| `PUT` | `/api/quizzes/:qid` | Partial settings; optionally `questions` and/or `published` | `200 QuizDetails`; owning faculty only |
| `DELETE` | `/api/quizzes/:qid` | None | `204`; owning faculty; remove related questions/attempts |

Use the JSON error/status conventions above. An enrolled student requesting unpublished details receives `403`; a nonexistent quiz returns `404`. Published details remain readable outside the availability window. The attempt API checks the window when starting an attempt.

### Settings and defaults

`QuizDetails` extends the existing `QuizListItem` with these settings and `requiresAccessCode: boolean`:

```ts
type QuizDraft = {
  title: string;                  // New Quiz
  description: string;            // empty; sanitized rich-text HTML
  quizType: "GRADED_QUIZ" | "PRACTICE_QUIZ" | "GRADED_SURVEY" | "UNGRADED_SURVEY";
  assignmentGroup: "QUIZZES" | "EXAMS" | "ASSIGNMENTS" | "PROJECT";
  shuffleAnswers: boolean;        // true
  timeLimit: number | null;       // 20 minutes; null disables the limit
  multipleAttempts: boolean;     // false
  attemptLimit: number;           // 1
  showCorrectAnswers: "NEVER" | "AFTER_SUBMISSION" | "AFTER_DUE_DATE" | "AT_DATE";
  showCorrectAnswersAt: string | null;
  accessCode: string;             // empty; faculty response only
  oneQuestionAtATime: boolean;    // true
  webcamRequired: boolean;        // false
  lockQuestionsAfterAnswering: boolean; // false
  dueAt: string | null;
  availableAt: string | null;
  availableUntil: string | null;
};
```

Default `quizType` is `GRADED_QUIZ`, `assignmentGroup` is `QUIZZES`, answer visibility is `NEVER`, and dates are `null`. The latter visibility choice is the frontend's initial setting; the assignment does not specify a default. With multiple attempts disabled, save `attemptLimit: 1`. An enabled time limit and attempt limit must be positive whole numbers. An explicit answer-release date is required for `AT_DATE`; `AFTER_DUE_DATE` requires a due date. Until must be later than Available from when both are set.

Datetime inputs show the browser's local time and send ISO timestamps with a timezone. The existing availability-window interpretation remains unchanged. Points and question count are read-only totals computed from the saved questions, never accepted as authoritative client values.

Faculty details include `accessCode`. Student details omit the code and all questions/answer keys, while exposing whether a code is required through `requiresAccessCode`. `latestAttempt` contains only that student's latest submitted score and submission date, or `null`; in-progress attempts are excluded and faculty details return `null`. The student page requests questions through the attempt API.

### Question shapes

All saved questions have `_id`, `title`, numeric nonnegative `points`, and `question` as sanitized rich-text HTML. Their order in the array is their display order.

```ts
type MultipleChoiceQuestion = {
  _id: string;
  title: string;
  points: number;
  question: string;
  type: "MULTIPLE_CHOICE";
  choices: { _id: string; text: string }[];
  correctChoiceId: string;
};
type TrueFalseQuestion = {
  _id: string;
  title: string;
  points: number;
  question: string;
  type: "TRUE_FALSE";
  correctAnswer: boolean;
};
type FillBlankQuestion = {
  _id: string;
  title: string;
  points: number;
  question: string;
  type: "FILL_IN_THE_BLANK";
  answers: string[];
};
```

The frontend requires a title/body, at least two nonempty multiple-choice choices with exactly one valid correct choice ID, and at least one nonempty accepted blank answer. Choice IDs remain stable when choices are removed. Grading trims blank answers and compares them case-insensitively. Preserve only fields belonging to the selected type, and validate them independently on the server.

New questions use local `draft-...` IDs to keep editor cards stable. The request omits those temporary IDs; generate real IDs on the server. Existing question IDs must belong to this quiz. Choice IDs are identifiers within a question. Do not allow an update to attach questions from another quiz or change quiz/course ownership.

### Save and cancel behavior

Updating an individual question changes the local editor draft. Its Cancel discards that question's edits. Quiz Cancel discards all unsaved settings/question changes and returns to the list without a save request.

Quiz Save sends the editable settings, the full ordered `questions` array, and the current `published` value in **one PUT**. The server validates the complete payload before writing, then saves settings, embedded questions, publication state, and calculated totals in one MongoDB document update. Invalid input leaves the previous quiz unchanged. Omitting `questions` means leave them unchanged; an explicit `[]` removes all questions. Fields not supplied in a partial update remain unchanged, apart from the dependent attempt-limit and answer-date normalization described above. Caller-supplied quiz IDs, course/owner fields, points, and question counts cannot override server values.

Save preserves publication state and returns the UI to Details. Save and Publish includes `published: true` in the same request and returns to the list. Saving a draft's questions must not publish it. The list's publish toggle sends only `{ published: boolean }`, leaving settings/questions untouched.

The frontend filters rich text with DOMPurify. The server uses `sanitize-html` with the same formatting tags: `p`, `div`, `br`, `b`, `strong`, `i`, `em`, `u`, `ul`, `ol`, `li`, `blockquote`, `h2`, and `h3`, with no attributes. Question bodies must contain text after cleanup; descriptions may be empty. Other question fields are plain text. Correct answers are available only through the owning faculty member's questions endpoint.

## Student attempts (M4)

These three endpoints implement the frontend contract from PR #6. Faculty preview uses the existing faculty quiz and question reads. A preview is graded in the browser and creates no attempt.

| Method | Path | Request | Success response |
| --- | --- | --- | --- |
| GET | `/api/quizzes/:qid/attempts/me` | None | `200`: current student's status and latest submitted result |
| POST | `/api/quizzes/:qid/attempts` | `{}` or `{ accessCode }` | `201` for a new attempt, `200` to resume; original question order and deadline |
| PUT | `/api/quizzes/:qid/attempts/:aid/submit` | `{ answers }` | `200`: graded result with the server's submission time |

- **Status** has `attemptsUsed` and `attemptLimit` (integers), `canStart` and `requiresAccessCode` (booleans), an optional explanation in `reason` (string or null), `active` (active attempt or null), and `latest` (result or null). Reserve one slot on start. An active attempt can be resumed even when all slots are reserved. Keep the latest submitted result readable after the quiz closes.
- **Active attempt** contains `_id`, `questions`, `oneQuestionAtATime`, `lockQuestionsAfterAnswering` and `expiresAt` (ISO time or null). Each question has `_id`, `type`, `title`, `question` and `points`. Multiple choice adds `choices: [{ _id, text }]`. Keep answer keys on the server and keep question data, choice order and deadline stable throughout the attempt.
- **Submission** maps question IDs to choice IDs, booleans, or fill-in text. Missing entries are unanswered. Grade against the attempt's questions. Compare blanks with the accepted answers after trimming whitespace and ignoring case.
- Older M1 attempt summaries contain only a score and date. When no per-question result exists, return `latest: null` and retain the summary in quiz details. The student can still see the saved score and date.
- **Result** contains `score`, `points`, `submittedAt` and `questions`. Each entry contains the original question, the student's `answer` (or null), a boolean `correct`, and `correctAnswer` only when the quiz's release setting permits it. The latest result is read-only. A new submission also updates the student's `latestAttempt` summary in the quiz list and details.
- **Server checks.** Derive the student from the session and check enrollment, publication, access code, availability and remaining attempts on start. Resume the same active attempt on repeated starts. Only its owner can submit it. Enforce the deadline on the server and settle each attempt once, including timeout. A retried submission must return the existing result without changing the grade or using another attempt. Return the JSON error shape above for denied starts and expired attempts.

### Attempt rules

- All three endpoints require a Student session, enrollment, and a published quiz. Missing sessions return `401`; other roles, missing enrollment, unpublished quizzes, or an incorrect access code return `403`. Missing quizzes and attempts, including another student's attempt ID, return `404`.
- New attempts require `availableAt <= now < availableUntil`; null boundaries are unbounded. Due dates do not close a quiz. An empty quiz, a closed/not-yet-open quiz, or an exhausted limit returns `409`. Status reports `canStart: false` with a reason instead. An existing active attempt resumes without another access-code check or another slot.
- Every started attempt reserves a slot, including one that later times out. Older score-only records also count. Unique indexes allow one active attempt and one record per attempt number for each student/quiz. Concurrent starts resume the same attempt; submitting updates only an in-progress record. A completed result cannot be overwritten.
- At start, store the questions, answer keys, choice order, points, and navigation settings. Later edits to the quiz do not change this snapshot or its grade. The student's question response excludes answer keys. Correct-answer release uses the quiz's current visibility setting and the attempt's original keys.
- Submission accepts only question IDs from that attempt. Multiple-choice answers must be existing choice IDs, true/false answers must be booleans, and blanks must be strings. Unknown IDs, invalid choices, and wrong types return `400` without saving. Empty `answers: {}` is valid and scores zero. Client-supplied identity, score, points, and timestamps are ignored.
- Submitted records remain in MongoDB, but the status endpoint returns only the latest. Replaying that submission returns its saved result; replaying an older submission after a newer result exists returns `409`. Legacy score-only submissions cannot be turned into full answer records through this endpoint.

### Timing and resuming

`expiresAt` is the earlier of the start time plus the time limit and the quiz's Until date; it is null only when both limits are absent. It stays fixed on resume. The browser stops editing at this time. The server allows five seconds for the final request to arrive, so the browser's automatic submission at zero is accepted. This is a delivery allowance, not a reset of the timer.

After that allowance, status, start, or submit settles an unfinished attempt once with unanswered questions and a zero score. There is no background timer or draft-answer API: unsubmitted answers live in the current browser page. Refreshing an active attempt restores its questions and deadline, not partially entered answers. Status returns the saved timeout result; a first late submission returns `410`, and the client reloads status to display it. A retry of the latest settled submission returns `200` with the same result.

No new environment variables are required. For a fresh manual attempt, create a new quiz or increase the demo quiz's attempt limit: the existing seed students already have score-only attempts.
