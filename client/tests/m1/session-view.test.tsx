import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import Session from "@/app/(kambaz)/account/Session";
import { AccountProvider, useAccountContext } from "@/app/(kambaz)/account/AccountContext";
import * as client from "@/app/(kambaz)/account/client";
import { faculty, student } from "../helpers/fixtures";

vi.mock("@/app/(kambaz)/account/client", () => ({ profile: vi.fn() }));

function AccountPage() {
  const { currentUser, setCurrentUser } = useAccountContext();
  const [draft, setDraft] = useState("");
  return <>
    <p>{currentUser?.username ?? "Signed out"}</p>
    <input aria-label="Draft" value={draft} onChange={(event) => setDraft(event.target.value)} />
    <button onClick={() => setCurrentUser(student)}>Switch to student</button>
    <button onClick={() => setCurrentUser(null)}>Sign out</button>
  </>;
}

test("restoring an account and switching users clears the previous user's page state", async () => {
  vi.mocked(client.profile).mockResolvedValue(faculty);
  const user = userEvent.setup();
  const view = render(<AccountProvider><Session><AccountPage /></Session></AccountProvider>);
  expect(await screen.findByText(faculty.username)).toBeInTheDocument();
  await user.type(screen.getByLabelText("Draft"), "Faculty draft");
  await user.click(screen.getByRole("button", { name: "Switch to student" }));
  expect(screen.getByText(student.username)).toBeInTheDocument();
  expect(screen.getByLabelText("Draft")).toHaveValue("");
  await user.type(screen.getByLabelText("Draft"), "Student draft");
  await user.click(screen.getByRole("button", { name: "Sign out" }));
  expect(screen.getByText("Signed out")).toBeInTheDocument();
  expect(screen.getByLabelText("Draft")).toHaveValue("");
  view.unmount();
});
