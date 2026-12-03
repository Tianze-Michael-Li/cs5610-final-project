"use client";

import axios from "axios";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as client from "../client";
import { useAccountContext, type UserRole } from "../AccountContext";

export default function Signup() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Extract<UserRole, "FACULTY" | "STUDENT">>("STUDENT");
  const { setCurrentUser } = useAccountContext();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const signup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    if (!username.trim()) {
      setError("Enter a username.");
      return;
    }
    setError("");
    setPending(true);
    try {
      const user = await client.signup({ username: username.trim(), password, role });
      setCurrentUser(user);
      router.push("/account/profile");
    } catch (error) {
      setError(axios.isAxiosError(error) && error.response?.status === 409
        ? "That username is already in use. Choose another username."
        : "Sign-up is unavailable. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form id="wd-signup-screen" className="max-w-sm" onSubmit={signup}>
      <h3 className="mb-3 text-2xl font-semibold">Sign up</h3>
      {error && <p role="alert">{error}</p>}
      <label htmlFor="wd-username" className="mb-1 block">Username</label>
      <input
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        id="wd-username"
        placeholder="username"
        autoComplete="username"
        required
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
      <label htmlFor="wd-password" className="mb-1 block">Password</label>
      <input
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        id="wd-password"
        placeholder="password"
        type="password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <label htmlFor="wd-role" className="mb-1 block">Role</label>
      <select id="wd-role" className="mb-3 w-full rounded border border-neutral-300 px-3 py-2"
        value={role} onChange={(event) => setRole(event.target.value as typeof role)}>
        <option value="STUDENT">Student</option>
        <option value="FACULTY">Faculty</option>
      </select>
      <button className="mb-2 block w-full rounded bg-blue-600 px-3 py-2 text-white disabled:opacity-50" type="submit" disabled={pending} id="wd-signup-btn">
        {pending ? "Signing up…" : "Sign up"}
      </button>{" "}
      <Link href="/account/signin" id="wd-signin-link">
        Sign in
      </Link>
    </form>
  );
}
