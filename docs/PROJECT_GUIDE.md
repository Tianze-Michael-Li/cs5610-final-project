# Kambaz Quizzes: Design and User Guide

Tianze Li and Zhihao Qian · CS5610, Section 09

## Project goal

This project adds quizzes to the Kambaz application from our course assignments. Faculty create and publish quizzes for their courses. Students enroll, answer questions, and return to see their latest answers and score. We support multiple choice, true/false, and fill in the blank.

[Source code](https://github.com/Tianze-Michael-Li/cs5610-final-project) · [Local setup and demo accounts](../README.md#local-setup) · [API reference](API.md)

## How it is built

- **Client:** Next.js and React render the pages, Tailwind handles styling, and Zustand holds shared course state. Forms keep their drafts in React state. The client sends HTTP requests to the API.
- **Server:** Node.js and Express handle requests, check the signed-in user's role and course access, and read or write data through Mongoose.
- **Database:** MongoDB stores accounts, courses, enrollments, quizzes, attempts, and login sessions. Each browser tab sends its login token with API requests; MongoDB stores the token's hash and expiry time.

Questions are stored inside their quiz document. This lets the editor save settings and questions together, so an invalid question cannot leave half of an edit saved.

Each student attempt stores a copy of the questions and answer keys at the time it starts. Later faculty edits therefore do not change an earlier attempt's questions or grade. The server grades submissions and checks attempt limits; it does not accept a score supplied by the browser. Faculty preview runs in the browser and does not create a student attempt.

## Faculty guide

1. Choose **Sign up**, enter a username and password, and select **Faculty**. After registration, open **Dashboard**. Existing users can use **Sign in**.
2. Under **New Course**, enter the course information and click **Add**. Open the course card, then select **Quizzes** in the course menu.
3. Click **+ Quiz**. This creates an unpublished **New Quiz** and opens its editor. In **Details**, enter the title and instructions. Set the time limit, allowed attempts, answer visibility, access code, and dates as needed.
4. Open **Questions**, click **+ New Question**, then **Edit** on the new card. Choose a question type, enter the prompt and points, and set the answer. Multiple choice uses one correct choice; true/false uses a radio button; fill in the blank accepts a list of answers, ignoring case.
5. Click **Save Question** or **Update Question** to finish that question. Then click **Save** at the bottom to store the whole quiz and return to Details. **Save and Publish** also publishes it and returns to the list. **Cancel** discards unsaved quiz edits.
6. From Details, choose **Preview**, answer the questions, and submit to check the score. **Edit Quiz** returns to the Questions tab.
7. On the quiz list, use the status icon or three-dot menu to publish or unpublish. The menu also provides Edit, Delete, and sorting by name, due date, or available date.

The **Until** date closes a quiz. The **Due** date alone does not prevent students from starting it.

## Student guide

1. Sign up with the **Student** role, or sign in to an existing student account.
2. On Dashboard, choose **Browse courses**, click **Enroll** on a course, then return to **My courses**. Open the course and select **Quizzes**.
3. Open a published quiz and select **Take the Quiz**. Enter the access code if prompted, then click **Start quiz**. The page explains if the quiz is closed, not yet open, or has no attempts left.
4. Answer the questions and click **Submit Quiz**. If questions appear one at a time, use **Next** to reach the final question. When a timer reaches zero, the page submits the current answers automatically.
5. The result shows the score, submission time, and answers, with green checks for correct responses and red crosses for incorrect ones. Submitted answers cannot be edited. Return through **View Latest Attempt** to see the result again. **Retake quiz** is available when the quiz is open and attempts remain; the new result replaces the previous result shown on screen.

Use **Account → Profile** to update personal details or sign out.

To use different accounts in the same browser, open separate tabs and sign in to an account in each one. Refreshing keeps the tab's login. Signing out ends that login session without signing out other independently logged-in tabs. Sessions expire after 24 hours.

Refreshing an unfinished attempt restores its questions and deadline, but clears answers that have not been submitted. Starting an attempt uses one of the allowed attempts. For local demonstrations, create a new quiz: older seed records contain scores without individual answers.
