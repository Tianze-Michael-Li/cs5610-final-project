"use client";

import { create } from "zustand";

export type Enrollment = { _id: string; user: string; course: string };

type EnrollmentsStore = {
  enrollments: Enrollment[];
  setEnrolledCourses: (userId: string, courseIds: string[]) => void;
  enroll: (userId: string, courseId: string) => void;
  unenroll: (userId: string, courseId: string) => void;
};

export const useEnrollmentsStore = create<EnrollmentsStore>((set) => ({
  enrollments: [],
  setEnrolledCourses: (userId, courseIds) =>
    set({
      enrollments: courseIds.map((course) => ({ _id: userId + "/" + course, user: userId, course })),
    }),
  enroll: (userId, courseId) =>
    set((state) => ({
      enrollments: state.enrollments.some(
        (e) => e.user === userId && e.course === courseId,
      )
        ? state.enrollments
        : [...state.enrollments, { _id: crypto.randomUUID(), user: userId, course: courseId }],
    })),
  unenroll: (userId, courseId) =>
    set((state) => ({
      enrollments: state.enrollments.filter(
        (e) => e.user !== userId || e.course !== courseId,
      ),
    })),
}));
