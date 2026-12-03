"use client";

import { create } from "zustand";

export type Assignment = {
  _id: string;
  title: string;
  course: string;
  description: string;
  points: number;
  due: string;
  available: string;
  availableUntil?: string;
  group?: string;
  displayGradeAs?: string;
  submissionType?: string;
  textEntry?: boolean;
  websiteUrl?: boolean;
  mediaRecordings?: boolean;
  studentAnnotation?: boolean;
  fileUploads?: boolean;
  assignTo?: string;
};

export const emptyAssignment: Assignment = {
  _id: "0",
  course: "",
  title: "New Assignment",
  description: "",
  points: 100,
  due: "",
  available: "",
  availableUntil: "",
  group: "ASSIGNMENTS",
  displayGradeAs: "Percentage",
  submissionType: "Online",
  textEntry: false,
  websiteUrl: true,
  mediaRecordings: false,
  studentAnnotation: false,
  fileUploads: false,
  assignTo: "Everyone",
};

type AssignmentsStore = {
  assignments: Assignment[];
  setAssignments: (assignments: Assignment[]) => void;
  addAssignment: (assignment: Assignment) => void;
  updateAssignment: (assignment: Assignment) => void;
  deleteAssignment: (assignmentId: string, courseId: string) => void;
};

export const useAssignmentsStore = create<AssignmentsStore>((set) => ({
  assignments: [],
  setAssignments: (assignments) => set({ assignments }),
  addAssignment: (assignment) =>
    set((state) => ({
      assignments: [...state.assignments, assignment],
    })),
  updateAssignment: (assignment) =>
    set((state) => ({
      assignments: state.assignments.map((a) =>
        a._id === assignment._id && a.course === assignment.course
          ? assignment
          : a,
      ),
    })),
  deleteAssignment: (assignmentId, courseId) =>
    set((state) => ({
      assignments: state.assignments.filter(
        (assignment) =>
          assignment._id !== assignmentId || assignment.course !== courseId,
      ),
    })),
}));
