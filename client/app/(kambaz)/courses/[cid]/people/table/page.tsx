"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { FaUserCircle } from "react-icons/fa";
import { emptyUser, useAccountContext, type User } from "../../../../account/AccountContext";
import { useEnrollmentsStore } from "../../../../store/enrollmentsStore";
import { usePeopleStore } from "../../../../store/peopleStore";

export default function PeopleTable() {
  const { cid } = useParams<{ cid: string }>();
  const { currentUser } = useAccountContext();
  const users = usePeopleStore((state) => state.users);
  const addUser = usePeopleStore((state) => state.addUser);
  const enrollments = useEnrollmentsStore((state) => state.enrollments);
  const enroll = useEnrollmentsStore((state) => state.enroll);
  const [showForm, setShowForm] = useState(false);
  const [person, setPerson] = useState<User>(emptyUser);
  const people = currentUser
    ? [...users.filter((user) => user._id !== currentUser._id), currentUser]
    : users;
  const enrolled = people.filter((usr) =>
    enrollments.some(
      (enrollment) => enrollment.user === usr._id && enrollment.course === cid,
    ),
  );
  const addPerson = () => {
    if (currentUser?.role !== "FACULTY") return;
    if (!person.firstName.trim() || !person.lastName.trim()) return;
    const user = { ...person, _id: crypto.randomUUID() };
    addUser(user);
    enroll(user._id, cid);
    setPerson(emptyUser);
    setShowForm(false);
  };
  return (
    <div id="wd-people-table" className="overflow-x-auto">
      {currentUser?.role === "FACULTY" && <button type="button" id="wd-add-people" className="mb-3 rounded bg-blue-600 px-3 py-2 text-white"
        onClick={() => setShowForm(!showForm)}>Add People</button>}
      {showForm && currentUser?.role === "FACULTY" && (
        <div className="mb-4 flex flex-wrap items-center gap-2" id="wd-people-form">
          <input placeholder="First Name" value={person.firstName}
            className="rounded border p-2"
            onChange={(e) => setPerson({ ...person, firstName: e.target.value })} />
          <input placeholder="Last Name" value={person.lastName}
            className="rounded border p-2"
            onChange={(e) => setPerson({ ...person, lastName: e.target.value })} />
          <input placeholder="Login ID" value={person.loginId}
            className="rounded border p-2"
            onChange={(e) => setPerson({ ...person, loginId: e.target.value })} />
          <input placeholder="Section" value={person.section}
            className="rounded border p-2"
            onChange={(e) => setPerson({ ...person, section: e.target.value })} />
          <select value={person.role} className="rounded border p-2"
            onChange={(e) => setPerson({ ...person, role: e.target.value as User["role"] })}>
            <option value="STUDENT">Student</option><option value="TA">TA</option>
            <option value="FACULTY">Faculty</option><option value="ADMIN">Admin</option>
          </select>
          <button type="button" onClick={addPerson} className="rounded bg-blue-600 px-3 py-2 text-white">Add</button>
          <button type="button" onClick={() => setShowForm(false)} className="rounded border px-3 py-2">Cancel</button>
        </div>
      )}
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-300">
            <th className="p-2">Name</th>
            <th className="p-2">Login ID</th>
            <th className="p-2">Section</th>
            <th className="p-2">Role</th>
            <th className="p-2">Last Activity</th>
            <th className="p-2">Total Activity</th>
          </tr>
        </thead>
        <tbody>
          {enrolled.map((user) => (
            <tr key={user._id} className="odd:bg-neutral-50">
              <td className="wd-full-name p-2 text-nowrap">
                <FaUserCircle className="me-2 inline align-middle text-3xl text-neutral-500" />
                <span className="wd-first-name">{user.firstName}</span>{" "}
                <span className="wd-last-name">{user.lastName}</span>
              </td>
              <td className="wd-login-id p-2">{user.loginId}</td>
              <td className="wd-section p-2">{user.section}</td>
              <td className="wd-role p-2">{user.role}</td>
              <td className="wd-last-activity p-2">{user.lastActivity}</td>
              <td className="wd-total-activity p-2">{user.totalActivity}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
