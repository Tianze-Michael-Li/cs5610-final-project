"use client";

import { useEffect, useState } from "react";
import * as client from "../../client";
import { useParams, useRouter } from "next/navigation";
import { FaPlus, FaSearch } from "react-icons/fa";
import AssignmentItem from "./AssignmentItem";
import { useAssignmentsStore } from "../../../store/assignmentsStore";
import { useAccountContext } from "../../../account/AccountContext";

export default function Assignments() {
  const { cid } = useParams<{ cid: string }>();
  const router = useRouter();
  const { currentUser } = useAccountContext();
  const setAssignments = useAssignmentsStore((state) => state.setAssignments);
  const [loadedCourse, setLoadedCourse] = useState("");
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let active = true;
    client.findAssignmentsForCourse(cid).then((assignments) => {
      if (!active) return;
      setAssignments(assignments);
      setLoadedCourse(cid);
      setLoadError("");
    }).catch(() => { if (active) setLoadError("Unable to load assignments."); });
    return () => { active = false; };
  }, [cid, setAssignments]);
  const allAssignments = useAssignmentsStore((state) => state.assignments);
  const deleteAssignment = useAssignmentsStore((state) => state.deleteAssignment);
  const [search, setSearch] = useState("");
  const assignments = allAssignments.filter(
    (assignment) =>
      assignment.course === cid &&
      assignment.title.toLowerCase().includes(search.toLowerCase()),
  );
  if (loadError) return <p role="alert">{loadError}</p>;
  if (loadedCourse !== cid) return <p>Loading assignments…</p>;

  return (
    <div id="wd-assignments">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="relative">
          <FaSearch className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-500" />
          <input
            placeholder="Search for Assignments"
            id="wd-search-assignment"
            className="rounded border py-1.5 pr-3 pl-9 text-sm"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {currentUser?.role === "FACULTY" && <div className="flex gap-2">
          <button
            id="wd-add-assignment-group"
            type="button"
            className="inline-flex items-center gap-1 rounded border px-3 py-1.5 text-sm"
          >
            <FaPlus /> Group
          </button>
          <button
            id="wd-add-assignment"
            type="button"
            onClick={() => router.push(`/courses/${cid}/assignments/new`)}
            className="inline-flex items-center gap-1 rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white"
          >
            <FaPlus /> Assignment
          </button>
        </div>}
      </div>
      <h3
        id="wd-assignments-title"
        className="mb-3 flex items-center justify-between rounded bg-neutral-200 p-3 text-lg"
      >
        <span>ASSIGNMENTS 40% of Total</span>
        {currentUser?.role === "FACULTY" && <button
          type="button"
          className="inline-flex items-center rounded border bg-white px-2 py-0.5 text-sm"
        >
          <FaPlus />
        </button>}
      </h3>
      <ul id="wd-assignment-list" className="m-0 list-none p-0">
        {assignments.map((assignment) => (
          <AssignmentItem
            key={assignment._id}
            cid={cid}
            aid={assignment._id}
            title={assignment.title}
            details={`Multiple Modules | Not available until ${assignment.available} | Due ${assignment.due} | ${assignment.points} pts`}
            onDelete={async () => {
              if (window.confirm(`Are you sure you want to remove ${assignment.title}?`)) {
                try {
                  await client.deleteAssignment(assignment._id);
                  deleteAssignment(assignment._id, cid);
                } catch { window.alert("Unable to delete the assignment."); }
              }
            }}
          />
        ))}
      </ul>
    </div>
  );
}
