"use client";

import axios from "axios";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as client from "../client";
import { useAccountContext } from "../AccountContext";

export default function Signin() {
  const [credentials, setCredentials] = useState({
    username: "",
    password: "",
  });
  const { setCurrentUser } = useAccountContext();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const signin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    if (!credentials.username.trim()) {
      setError("Enter a username.");
      return;
    }
    setError("");
    setPending(true);
    try {
      const user = await client.signin({ ...credentials, username: credentials.username.trim() });
      setCurrentUser(user);
      router.push("/dashboard");
    } catch (error) {
      setError(axios.isAxiosError(error) && error.response?.status === 401
        ? "Incorrect username or password."
        : "Sign-in is unavailable. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form id="wd-signin-screen" className="max-w-sm" onSubmit={signin}>
      <h3 className="mb-3 text-2xl font-semibold">Sign in</h3>
      {error && <p role="alert">{error}</p>}
      <label htmlFor="wd-username" className="mb-1 block">Username</label>
      <input
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        placeholder="username"
        id="wd-username"
        autoComplete="username"
        required
        value={credentials.username}
        onChange={(e) =>
          setCredentials({ ...credentials, username: e.target.value })
        }
      />
      <label htmlFor="wd-password" className="mb-1 block">Password</label>
      <input
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        placeholder="password"
        type="password"
        id="wd-password"
        autoComplete="current-password"
        required
        value={credentials.password}
        onChange={(e) =>
          setCredentials({ ...credentials, password: e.target.value })
        }
      />
      <button className="mb-2 block w-full rounded bg-blue-600 px-3 py-2 text-white disabled:opacity-50" type="submit" disabled={pending} id="wd-signin-btn">
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <Link href="/account/signup" id="wd-signup-link">
        Sign up
      </Link>
    </form>
  );
}
