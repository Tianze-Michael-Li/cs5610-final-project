"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAccountContext } from "../account/AccountContext";
import { useCoursesStore, type Course } from "../store/coursesStore";
import { useEnrollmentsStore } from "../store/enrollmentsStore";
import * as client from "./client";

export default function CourseData({ children }: { children: ReactNode }) {
  const { currentUser } = useAccountContext();
  const userId = currentUser?._id ?? "";
  const role = currentUser?.role;
  const accountPage = usePathname().startsWith("/account");
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [errorFor, setErrorFor] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const setCourses = useCoursesStore((state) => state.setCourses);
  const setEnrolledCourses = useEnrollmentsStore((state) => state.setEnrolledCourses);

  useEffect(() => {
    if (!userId) {
      setCourses([]);
      setEnrolledCourses("", []);
      return;
    }
    if (accountPage) return;
    let active = true;
    const load = async () => {
      const [courses, enrolled]: [Course[], Course[]] = await Promise.all([
        role === "STUDENT" ? client.fetchAllCourses() : Promise.resolve([]),
        client.findMyCourses(),
      ]);
      if (!active) return;
      setCourses(role === "STUDENT" ? courses : enrolled);
      setEnrolledCourses(userId, enrolled.map((course) => course._id));
      setLoadedFor(userId);
      setErrorFor(null);
    };
    load().catch(() => { if (active) setErrorFor(userId); });
    return () => { active = false; };
  }, [userId, role, accountPage, attempt, setCourses, setEnrolledCourses]);

  if (!currentUser || accountPage) return children;
  if (errorFor === userId) {
    return (
      <div role="alert">
        <p>Unable to load courses.</p>
        <button className="mt-2 rounded border px-3 py-1.5" type="button" onClick={() => {
          setErrorFor(null);
          setLoadedFor(null);
          setAttempt(attempt + 1);
        }}>
          Try again
        </button>
      </div>
    );
  }
  if (loadedFor !== userId) return <p role="status">Loading courses…</p>;
  return children;
}
