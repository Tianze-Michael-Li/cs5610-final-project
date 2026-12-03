import { useState } from "react";
import Link from "next/link";
import * as client from "../courses/client";
import Image from "next/image";
import { useCoursesStore, type Course } from "../store/coursesStore";
import { useAccountContext } from "../account/AccountContext";
import { useEnrollmentsStore } from "../store/enrollmentsStore";

export default function CourseCard({
  course,
  onEdit,
}: {
  course: Course;
  onEdit: () => void;
}) {
  const deleteCourse = useCoursesStore((state) => state.deleteCourse);
  const { currentUser } = useAccountContext();
  const enrollments = useEnrollmentsStore((state) => state.enrollments);
  const enroll = useEnrollmentsStore((state) => state.enroll);
  const unenroll = useEnrollmentsStore((state) => state.unenroll);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const canManage = currentUser?.role === "FACULTY";
  const enrolled = enrollments.some(
    (enrollment) => enrollment.user === currentUser?._id && enrollment.course === course._id,
  );

  const onDelete = async () => {
    if (!canManage || pending || !window.confirm("Delete " + course.name + "?")) return;
    setPending(true);
    setError("");
    try {
      await client.deleteCourse(course._id);
      deleteCourse(course._id);
    } catch {
      setError("Unable to delete this course. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const changeEnrollment = async () => {
    if (!currentUser || currentUser.role !== "STUDENT" || pending) return;
    setPending(true);
    setError("");
    try {
      if (enrolled) {
        await client.unenrollFromCourse(course._id);
        unenroll(currentUser._id, course._id);
      } else {
        await client.enrollInCourse(course._id);
        enroll(currentUser._id, course._id);
      }
    } catch {
      setError("Unable to change enrollment. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const courseSummary = (
    <>
      <Image
        src={course.image || "/images/reactjs.jpg"}
        width={300}
        height={160}
        alt={course.name}
        className="h-40 w-full object-cover"
      />
      <div className="p-4 pb-0">
        <h3 className="wd-dashboard-course-title mb-2 truncate text-lg font-semibold">
          {course.name}
        </h3>
        <p className="wd-dashboard-course-description mb-3 h-[100px] overflow-hidden text-sm text-neutral-600">
          {course.description}
        </p>
      </div>
    </>
  );

  return (
    <div className="wd-dashboard-course w-[300px] max-w-full overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm">
      {enrolled ? (
        <Link href={"/courses/" + course._id + "/home"}
          className="wd-dashboard-course-link block text-neutral-900 no-underline">
          {courseSummary}
        </Link>
      ) : courseSummary}
      <div className="flex flex-wrap gap-2 p-4 pt-0">
        {enrolled && (
          <Link href={"/courses/" + course._id + "/home"}
            className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white">
            Go
          </Link>
        )}
        {canManage && (
          <>
            <button type="button" id="wd-edit-course-click" onClick={onEdit} disabled={pending}
              className="rounded bg-yellow-400 px-3 py-1.5 text-sm disabled:opacity-50">
              Edit
            </button>
            <button type="button" id="wd-delete-course-click" onClick={onDelete} disabled={pending}
              className="rounded bg-red-600 px-3 py-1.5 text-sm text-white disabled:opacity-50">
              Delete
            </button>
          </>
        )}
        {currentUser?.role === "STUDENT" && (
          <button type="button" onClick={changeEnrollment} disabled={pending}
            className={"rounded px-3 py-1.5 text-sm text-white disabled:opacity-50 " +
              (enrolled ? "bg-red-600" : "bg-green-600")}>
            {pending ? "Saving…" : enrolled ? "Unenroll" : "Enroll"}
          </button>
        )}
        {error && <p className="w-full text-sm text-red-700" role="alert">{error}</p>}
      </div>
    </div>
  );
}
