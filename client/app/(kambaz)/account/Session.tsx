"use client";

import axios from "axios";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { useAccountContext } from "./AccountContext";
import * as client from "./client";

export default function Session({
  children,
}: {
  children: ReactNode;
}) {
  const [pending, setPending] = useState(true);
  const [error, setError] = useState("");
  const { currentUser, setCurrentUser } = useAccountContext();

  useEffect(() => {
    let active = true;
    const fetchProfile = async () => {
      try {
        const currentUser = await client.profile();
        if (active) setCurrentUser(currentUser);
      } catch (error) {
        if (!active) return;
        setCurrentUser(null);
        if (!axios.isAxiosError(error) || error.response?.status !== 401) {
          setError("Unable to restore your session. Please sign in again.");
        }
      } finally {
        if (active) setPending(false);
      }
    };
    fetchProfile();
    return () => { active = false; };
  }, [setCurrentUser]);

  if (pending) {
    return <p className="p-6" role="status">Loading your session…</p>;
  }
  return (
    <>
      {error && (
        <div className="border-b border-red-200 bg-red-50 p-3 text-red-800 md:pl-[132px]" role="alert">
          {error}
          <button type="button" className="ml-3 underline" onClick={() => setError("")}>
            Dismiss
          </button>
        </div>
      )}
      <Fragment key={currentUser?._id ?? "signed-out"}>{children}</Fragment>
    </>
  );
}
