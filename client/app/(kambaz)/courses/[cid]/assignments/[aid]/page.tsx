"use client";

import { useEffect, useState } from "react";
import * as client from "../../../client";
import Link from "next/link";
import { useAccountContext } from "../../../../account/AccountContext";
import { useParams, useRouter } from "next/navigation";
import {
  emptyAssignment,
  useAssignmentsStore,
  type Assignment,
} from "../../../../store/assignmentsStore";

export default function AssignmentEditor() {
  const { cid, aid } = useParams<{ cid: string; aid: string }>();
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
  const assignments = useAssignmentsStore((state) => state.assignments);
  const assignment = assignments.find((a) => a._id === aid && a.course === cid);
  const isNew = aid === "new";

  if (currentUser?.role !== "FACULTY") {
    return <p>Only faculty can edit assignments.</p>;
  }
  if (loadError) return <p role="alert">{loadError}</p>;
  if (loadedCourse !== cid) return <p>Loading assignments…</p>;

  if (!isNew && !assignment) {
    return (
      <div id="wd-assignments-editor">
        <h2>Assignment not found</h2>
        <Link href={`/courses/${cid}/assignments`}>Back to Assignments</Link>
      </div>
    );
  }

  return (
    <AssignmentForm
      key={`${cid}/${aid}`}
      cid={cid}
      isNew={isNew}
      initialAssignment={assignment ?? { ...emptyAssignment, course: cid }}
    />
  );
}

function AssignmentForm({
  cid,
  isNew,
  initialAssignment,
}: {
  cid: string;
  isNew: boolean;
  initialAssignment: Assignment;
}) {
  const router = useRouter();
  const [assignment, setAssignment] = useState<Assignment>({ ...initialAssignment });
  const addAssignment = useAssignmentsStore((state) => state.addAssignment);
  const updateAssignment = useAssignmentsStore((state) => state.updateAssignment);
  const field = "w-full rounded border border-neutral-300 bg-white px-3 py-2";

  const save = async () => {
    const savedAssignment = { ...assignment, course: cid };
    try {
      if (isNew) {
        addAssignment(await client.createAssignmentForCourse(cid, savedAssignment));
      } else {
        updateAssignment(await client.updateAssignment(savedAssignment));
      }
    } catch {
      window.alert("Unable to save the assignment.");
      return;
    }
    router.push(`/courses/${cid}/assignments`);
  };
  return (
    <div id="wd-assignments-editor" className="max-w-3xl space-y-5">
      <div>
        <label htmlFor="wd-name" className="mb-1 block">
          Assignment Name
        </label>
        <input
          id="wd-name"
          value={assignment.title}
          onChange={(event) => setAssignment({ ...assignment, title: event.target.value })}
          className={field}
        />
      </div>
      <div>
        <label htmlFor="wd-description" className="mb-1 block">
          Description
        </label>
        <textarea
          id="wd-description"
          rows={8}
          aria-label="Assignment description"
          className={field}
          value={assignment.description}
          onChange={(event) =>
            setAssignment({ ...assignment, description: event.target.value })
          }
        />
      </div>
      <div className="grid items-start gap-3 sm:grid-cols-[160px_1fr]">
        <label htmlFor="wd-points" className="pt-2 sm:text-right">
          Points
        </label>
        <input
          id="wd-points"
          value={assignment.points}
          onChange={(event) =>
            setAssignment({ ...assignment, points: Number(event.target.value) })
          }
          type="number"
          className={field}
        />
        <label htmlFor="wd-group" className="pt-2 sm:text-right">
          Assignment Group
        </label>
        <select
          id="wd-group"
          value={assignment.group ?? "ASSIGNMENTS"}
          onChange={(event) => setAssignment({ ...assignment, group: event.target.value })}
          className={field}
        >
          <option value="ASSIGNMENTS">ASSIGNMENTS</option>
          <option value="QUIZZES">QUIZZES</option>
          <option value="EXAMS">EXAMS</option>
          <option value="PROJECT">PROJECT</option>
        </select>
        <label htmlFor="wd-display-grade-as" className="pt-2 sm:text-right">
          Display Grade as
        </label>
        <select
          id="wd-display-grade-as"
          value={assignment.displayGradeAs ?? "Percentage"}
          onChange={(event) =>
            setAssignment({ ...assignment, displayGradeAs: event.target.value })
          }
          className={field}
        >
          <option value="Percentage">Percentage</option>
        </select>
        <label htmlFor="wd-submission-type" className="pt-2 sm:text-right">
          Submission Type
        </label>
        <div className="rounded border border-neutral-300 p-4">
          <select
            id="wd-submission-type"
            value={assignment.submissionType ?? "Online"}
            onChange={(event) =>
              setAssignment({ ...assignment, submissionType: event.target.value })
            }
            className={field}
          >
            <option value="Online">Online</option>
          </select>
          <h4 className="my-4 font-semibold">Online Entry Options</h4>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                id="wd-text-entry"
                type="checkbox"
                checked={assignment.textEntry ?? false}
                onChange={(event) =>
                  setAssignment({ ...assignment, textEntry: event.target.checked })
                }
              />
              <label htmlFor="wd-text-entry">Text Entry</label>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="wd-website-url"
                type="checkbox"
                checked={assignment.websiteUrl ?? true}
                onChange={(event) =>
                  setAssignment({ ...assignment, websiteUrl: event.target.checked })
                }
              />
              <label htmlFor="wd-website-url">Website URL</label>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="wd-media-recordings"
                type="checkbox"
                checked={assignment.mediaRecordings ?? false}
                onChange={(event) =>
                  setAssignment({ ...assignment, mediaRecordings: event.target.checked })
                }
              />
              <label htmlFor="wd-media-recordings">Media Recordings</label>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="wd-student-annotation"
                type="checkbox"
                checked={assignment.studentAnnotation ?? false}
                onChange={(event) =>
                  setAssignment({ ...assignment, studentAnnotation: event.target.checked })
                }
              />
              <label htmlFor="wd-student-annotation">Student Annotation</label>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="wd-file-upload"
                type="checkbox"
                checked={assignment.fileUploads ?? false}
                onChange={(event) =>
                  setAssignment({ ...assignment, fileUploads: event.target.checked })
                }
              />
              <label htmlFor="wd-file-upload">File Uploads</label>
            </div>
          </div>
        </div>
        <span className="pt-2 sm:text-right">Assign</span>
        <div className="space-y-4 rounded border border-neutral-300 p-4">
          <div>
            <label htmlFor="wd-assign-to" className="mb-1 block font-semibold">
              Assign to
            </label>
            <input
              id="wd-assign-to"
              value={assignment.assignTo ?? "Everyone"}
              onChange={(event) =>
                setAssignment({ ...assignment, assignTo: event.target.value })
              }
              className={field}
            />
          </div>
          <div>
            <label htmlFor="wd-due-date" className="mb-1 block font-semibold">
              Due
            </label>
            <input
              id="wd-due-date"
              type="date"
              value={assignment.due}
              onChange={(event) => setAssignment({ ...assignment, due: event.target.value })}
              className={field}
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wd-available-from"
                className="mb-1 block font-semibold"
              >
                Available from
              </label>
              <input
                id="wd-available-from"
                type="date"
                value={assignment.available}
                onChange={(event) =>
                  setAssignment({ ...assignment, available: event.target.value })
                }
                className={field}
              />
            </div>
            <div>
              <label
                htmlFor="wd-available-until"
                className="mb-1 block font-semibold"
              >
                Until
              </label>
              <input
                id="wd-available-until"
                type="date"
                value={assignment.availableUntil ?? ""}
                onChange={(event) =>
                  setAssignment({ ...assignment, availableUntil: event.target.value })
                }
                className={field}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-neutral-200 pt-4">
        <Link
          id="wd-cancel"
          href={`/courses/${cid}/assignments`}
          className="rounded border border-neutral-300 bg-neutral-100 px-4 py-2 text-neutral-900 no-underline"
        >
          Cancel
        </Link>
        <button
          id="wd-save"
          type="button"
          onClick={save}
          className="rounded bg-red-600 px-4 py-2 text-white no-underline"
        >
          Save
        </button>
      </div>
    </div>
  );
}
