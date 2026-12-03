# API reference — M1 handoff

This describes the requests made by the current frontend. Except for the health check, these endpoints still need backend implementation. Update this document and the client types together when changing an interface.

## Connection and sessions

- Client: `http://localhost:3000`; API: `http://localhost:4000`.
- Set `NEXT_PUBLIC_HTTP_SERVER` in `client/.env.local`. Quiz requests require this value; restart the client after changing it.
- Requests include credentials. The backend needs a session cookie, an explicit allowed client origin, and CORS `credentials: true`. The current scaffold does not yet enable credentialed CORS.
- Use JSON request/response bodies. Return user/course/quiz objects directly, and list responses as arrays, without a wrapper such as `{ "quizzes": [...] }`.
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

Suggested error body: `{ "message": "A useful error message" }`. The current frontend primarily uses HTTP status and its own error text. Do not return `200 []` for a failed or unauthorized request.

## Health

`GET /api/health` is already implemented:

```json
{ "status": "ok" }
```

## Accounts

| Method | Path | Request | Successful response |
| --- | --- | --- | --- |
| `POST` | `/api/users/signup` | `{ username, password, role }` | User; establish a session |
| `POST` | `/api/users/signin` | `{ username, password }` | User; establish a session |
| `GET` | `/api/users/profile` | None | Current session's User |
| `PUT` | `/api/users/:id` | Updated profile fields | Updated User |
| `POST` | `/api/users/signout` | None | Clear the session; body unused |

Sign-up sends `role: "FACULTY"` or `"STUDENT"`. Return the stored role; the frontend uses the server response to decide which UI to show. A signed-out profile request must return `401`, rather than `200 null`.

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

Unused profile strings can be `""`. Do not return passwords. The profile client sends existing user fields and includes `password` only when it is nonempty. The backend must allow only permitted profile changes for the current user; receiving a `role` field does not authorize a role change.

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
};
```

The create form currently sends `_id: "0"` as a placeholder. Generate a real ID on the server and return the full saved Course. Persist the faculty/course relationship so the course remains in My Courses after refresh. Course updates also need to return the full saved object because the client replaces its local copy with that response.

Use local client image paths for M1. External image URLs would also need an agreed `next/image` remote-image configuration.

The frontend reconstructs its enrollment state from `/api/users/current/courses`; no separate enrollment-list endpoint is currently called. Protect course changes and membership on the backend.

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
- Return `200 []` for a genuinely empty list. The UI has dedicated `401` and `403` messages; `404` and other failures use its general error/retry state.

Frontend reference: `client/app/(kambaz)/courses/[cid]/quizzes/types.ts`, `client.ts`, and `list.ts`.

## Retained A5 screens

The reused Modules and Assignments pages also contain these client calls. Keep their interfaces compatible when bringing in the A5 backend. They are separate from the new M1 quiz-list endpoint, and have not been verified against this server.

| Methods | Path |
| --- | --- |
| `GET`, `POST` | `/api/courses/:cid/modules` |
| `PUT`, `DELETE` | `/api/modules/:mid` |
| `GET`, `POST` | `/api/courses/:cid/assignments` |
| `PUT`, `DELETE` | `/api/assignments/:aid` |

The retained People page currently adds entries to frontend state only; there is no People API client yet.

## Next interface decisions

Quiz create/update/delete/publish, Details, question editing, preview, submissions, grading, and attempt limits are not defined here yet. Before the next frontend increment, agree on the relevant request/response shapes and permission rules, then add them here alongside the implementation.
