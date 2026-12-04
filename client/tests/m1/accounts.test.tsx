import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import Signin from "@/app/(kambaz)/account/signin/page";
import Signup from "@/app/(kambaz)/account/signup/page";
import * as client from "@/app/(kambaz)/account/client";
import { faculty, student } from "../helpers/fixtures";

const { push, setCurrentUser } = vi.hoisted(() => ({
  push: vi.fn(), setCurrentUser: vi.fn(),
}));

// Replace navigation and API calls; render the real forms.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/app/(kambaz)/account/AccountContext", () => ({
  useAccountContext: () => ({ currentUser: null, setCurrentUser }),
}));
vi.mock("@/app/(kambaz)/account/client", () => ({
  signin: vi.fn(), signup: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(client.signin).mockReset();
  vi.mocked(client.signup).mockReset();
});

test("signing in saves the returned user and navigates to the dashboard", async () => {
  const user = userEvent.setup();
  vi.mocked(client.signin).mockResolvedValue(faculty);
  render(<Signin />);

  await user.type(screen.getByLabelText("Username"), " faculty ");
  await user.type(screen.getByLabelText("Password"), "test-password");
  await user.click(screen.getByRole("button", { name: "Sign in" }));

  await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
  expect(client.signin).toHaveBeenCalledWith({ username: "faculty", password: "test-password" });
  expect(setCurrentUser).toHaveBeenCalledWith(faculty);
});

test("incorrect credentials show an error and keep the user on the sign-in form", async () => {
  const user = userEvent.setup();
  vi.mocked(client.signin).mockRejectedValue({ isAxiosError: true, response: { status: 401 } });
  render(<Signin />);

  await user.type(screen.getByLabelText("Username"), "faculty");
  await user.type(screen.getByLabelText("Password"), "wrong-password");
  await user.click(screen.getByRole("button", { name: "Sign in" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect username or password.");
  expect(push).not.toHaveBeenCalled();
  expect(setCurrentUser).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
});

test.each(["STUDENT", "FACULTY"] as const)("signup submits the selected %s role", async (role) => {
  const user = userEvent.setup();
  const account = role === "FACULTY" ? faculty : student;
  vi.mocked(client.signup).mockResolvedValue(account);
  render(<Signup />);
  expect(screen.getByLabelText("Role")).toHaveValue("STUDENT");

  await user.type(screen.getByLabelText("Username"), account.username);
  await user.type(screen.getByLabelText("Password"), "test-password");
  await user.selectOptions(screen.getByLabelText("Role"), role);
  await user.click(screen.getByRole("button", { name: "Sign up" }));

  await waitFor(() => expect(push).toHaveBeenCalledWith("/account/profile"));
  expect(client.signup).toHaveBeenCalledWith({ username: account.username, password: "test-password", role });
  expect(setCurrentUser).toHaveBeenCalledWith(account);
});
