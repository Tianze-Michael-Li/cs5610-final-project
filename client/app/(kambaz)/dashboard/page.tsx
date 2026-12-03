"use client";

import { useState } from "react";
import { redirect } from "next/navigation";
import * as client from "../courses/client";
import CourseCard from "./CourseCard";
import {
  emptyCourse,
  useCoursesStore,
  type Course,
} from "../store/coursesStore";
import { useAccountContext } from "../account/AccountContext";
import { useEnrollmentsStore } from "../store/enrollmentsStore";

export default function Dashboard() {
  const courses = useCoursesStore((state) => state.courses);
  const addCourse = useCoursesStore((state) => state.addCourse);
  const updateCourse = useCoursesStore((state) => state.updateCourse);
  const [course, setCourse] = useState<Course>(emptyCourse);
  const { currentUser } = useAccountContext();
  const enrollments = useEnrollmentsStore((state) => state.enrollments);
  const enroll = useEnrollmentsStore((state) => state.enroll);
  const [error, setError] = useState("");
  const [showAllCourses, setShowAllCourses] = useState(false);
  const canManage = currentUser?.role === "FACULTY";
  const browsingCourses = currentUser?.role === "STUDENT" && showAllCourses;
  const visibleCourses = currentUser && !browsingCourses
    ? courses.filter((c) =>
        enrollments.some((e) => e.user === currentUser._id && e.course === c._id),
      )
    : courses;

  const onAdd = async () => {
    if (!currentUser || !canManage) {
      setError("Only faculty can add courses.");
      return;
    }
    try {
      const newCourse = await client.createCourse(course);
      addCourse(newCourse);
      enroll(currentUser._id, newCourse._id);
      setError("");
    } catch {
      setError("Unable to add the course.");
    }
  };
  const onUpdate = async () => {
    if (!canManage || course._id === "0") {
      setError("Select one of your courses to edit.");
      return;
    }
    try {
      updateCourse(await client.updateCourse(course));
      setError("");
    } catch {
      setError("Select a course to edit, then try again.");
    }
  };

  if (!currentUser) redirect("/account/signin");

  return (
    <div id="wd-dashboard">
      <div className="flex items-center justify-between gap-3">
        <h1 id="wd-dashboard-title">Dashboard</h1>
        {currentUser.role === "STUDENT" && <button
          type="button"
          id="wd-enrollments-toggle"
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white"
          aria-pressed={showAllCourses}
          onClick={() => setShowAllCourses(!showAllCourses)}
        >
          {browsingCourses ? "My courses" : "Browse courses"}
        </button>}
      </div>
      <hr />
      {error && <p role="alert">{error}</p>}
      {canManage && <div>
      <h5 className="flex flex-wrap items-center gap-2">
        New Course
        <button
          type="button"
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white"
          id="wd-add-new-course-click"
          onClick={onAdd}
        >
          Add
        </button>
        <button
          type="button"
          className="rounded bg-yellow-400 px-3 py-1.5 text-sm font-medium"
          id="wd-update-course-click"
          onClick={onUpdate}
        >
          Update
        </button>
      </h5>
      <input
        className="mb-2 mt-2 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
        value={course.name}
        onChange={(e) => setCourse({ ...course, name: e.target.value })}
        id="wd-course-name"
      />
      <textarea
        className="mb-3 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
        rows={3}
        value={course.description}
        onChange={(e) =>
          setCourse({ ...course, description: e.target.value })
        }
        id="wd-course-description"
      />
      <input
        className="mb-2 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
        value={course.number}
        onChange={(e) => setCourse({ ...course, number: e.target.value })}
        id="wd-course-number"
        aria-label="Course number"
      />
      <input
        type="date"
        className="mb-3 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
        value={course.startDate}
        onChange={(e) => setCourse({ ...course, startDate: e.target.value })}
        id="wd-course-start-date"
        aria-label="Course start date"
      />
      </div>}
      <hr />
      <h2 id="wd-dashboard-published">{browsingCourses ? "Available Courses" : "My Courses"} ({visibleCourses.length})</h2>
      <hr />
      {visibleCourses.length === 0 && (
        <p className="my-4">
          {canManage ? "You have not created any courses yet." : "You are not enrolled in any courses. Choose Browse courses to enroll."}
        </p>
      )}
      <div
        id="wd-dashboard-courses"
        className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
      >
        {visibleCourses.map((c) => (
          <CourseCard
            key={c._id}
            course={c}
            onEdit={() => setCourse(c)}
          />
        ))}
      </div>
    </div>
  );
}
