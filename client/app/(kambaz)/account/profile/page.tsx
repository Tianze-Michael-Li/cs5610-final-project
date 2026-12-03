"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as client from "../client";
import { useAccountContext, type User } from "../AccountContext";

export default function Profile() {
  const [profile, setProfile] = useState<User | null>(null);
  const { currentUser, setCurrentUser } = useAccountContext();
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!currentUser) {
      router.push("/account/signin");
      return;
    }
    // Chapter 4 keeps a separate editable draft of the context user.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfile({ ...currentUser, password: "" });
  }, [currentUser, router]);

  const signout = async () => {
    try {
      await client.signout();
      setCurrentUser(null);
      router.push("/account/signin");
    } catch {
      setError("Unable to sign out.");
    }
  };

  if (!currentUser || !profile) return null;
  return (
    <div id="wd-profile-screen" className="max-w-sm">
      <h3 className="mb-3 text-2xl font-semibold">Profile</h3>
      {error && <p role="alert">{error}</p>}
      <input
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        id="wd-username"
        value={profile.username ?? ""}
        onChange={(e) => setProfile({ ...profile, username: e.target.value })}
      />
      <input id="wd-password" placeholder="password" type="password"
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        value={profile.password ?? ""}
        onChange={(e) => setProfile({ ...profile, password: e.target.value })} />
      <input id="wd-firstname" placeholder="First Name"
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        value={profile.firstName ?? ""}
        onChange={(e) => setProfile({ ...profile, firstName: e.target.value })} />
      <input id="wd-lastname" placeholder="Last Name"
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        value={profile.lastName ?? ""}
        onChange={(e) => setProfile({ ...profile, lastName: e.target.value })} />
      <input id="wd-dob" type="date"
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        value={profile.dob ?? ""}
        onChange={(e) => setProfile({ ...profile, dob: e.target.value })} />
      <input id="wd-email" placeholder="Email" type="email"
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        value={profile.email ?? ""}
        onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
      <select id="wd-role" disabled
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        value={profile.role}>
        <option value="USER">User</option><option value="ADMIN">Admin</option>
        <option value="FACULTY">Faculty</option><option value="STUDENT">Student</option>
        <option value="TA">TA</option>
      </select>
      <button type="button" id="wd-update-profile"
        className="mb-2 block w-full rounded bg-blue-600 px-3 py-2 text-white"
        onClick={() => client.updateUser(profile).then(setCurrentUser).catch(() => setError("Unable to update profile."))}>Update</button>
      <button className="block w-full rounded bg-red-600 px-3 py-2 text-white" type="button" onClick={signout} id="wd-signout-btn">
        Sign out
      </button>
    </div>
  );
}
