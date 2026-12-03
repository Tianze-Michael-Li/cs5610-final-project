import axios from "axios";
import type { Course } from "../store/coursesStore";

const axiosWithCredentials = axios.create({ withCredentials: true, timeout: 10000 });
const HTTP_SERVER = process.env.NEXT_PUBLIC_HTTP_SERVER || "http://localhost:4000";
const COURSES_API = `${HTTP_SERVER}/api/courses`;
const USERS_API = `${HTTP_SERVER}/api/users`;

function readCourses(data: unknown): Course[] {
  if (!Array.isArray(data) || data.some((course) =>
    !course || typeof course._id !== "string" || typeof course.name !== "string"
  )) {
    throw new Error("Invalid course response");
  }
  return data as Course[];
}

export const fetchAllCourses = async () => {
  const { data } = await axiosWithCredentials.get(COURSES_API);
  return readCourses(data);
};
export const findMyCourses = async () => {
  const { data } = await axiosWithCredentials.get(`${USERS_API}/current/courses`);
  return readCourses(data);
};

export const createCourse = async (course: unknown) => {
  const { data } = await axiosWithCredentials.post(
    `${USERS_API}/current/courses`,
    course,
  );
  return data;
};

export const deleteCourse = async (courseId: string) => {
  const { data } = await axiosWithCredentials.delete(`${COURSES_API}/${courseId}`);
  return data;
};

export const updateCourse = async (course: { _id: string }) => {
  const { data } = await axiosWithCredentials.put(`${COURSES_API}/${course._id}`, course);
  return data;
};

export const findModulesForCourse = async (courseId: string) => {
  const response = await axiosWithCredentials.get(`${COURSES_API}/${courseId}/modules`);
  return response.data;
};

export const createModuleForCourse = async (courseId: string, module: unknown) => {
  const response = await axiosWithCredentials.post(`${COURSES_API}/${courseId}/modules`, module);
  return response.data;
};

const MODULES_API = HTTP_SERVER + "/api/modules";
export const deleteModule = async (moduleId: string) => {
  const response = await axiosWithCredentials.delete(`${MODULES_API}/${moduleId}`);
  return response.data;
};

export const updateModule = async (module: { _id: string }) => {
  const { data } = await axiosWithCredentials.put(`${MODULES_API}/${module._id}`, module);
  return data;
};

const ASSIGNMENTS_API = `${HTTP_SERVER}/api/assignments`;
export const findAssignmentsForCourse = async (courseId: string) => {
  const { data } = await axiosWithCredentials.get(`${COURSES_API}/${courseId}/assignments`);
  return data;
};
export const createAssignmentForCourse = async (courseId: string, assignment: unknown) => {
  const { data } = await axiosWithCredentials.post(
    `${COURSES_API}/${courseId}/assignments`,
    assignment,
  );
  return data;
};
export const updateAssignment = async (assignment: { _id: string }) => {
  const { data } = await axiosWithCredentials.put(`${ASSIGNMENTS_API}/${assignment._id}`, assignment);
  return data;
};
export const deleteAssignment = async (assignmentId: string) => {
  const { data } = await axiosWithCredentials.delete(`${ASSIGNMENTS_API}/${assignmentId}`);
  return data;
};

export const enrollInCourse = async (courseId: string) => {
  await axiosWithCredentials.post(USERS_API + "/current/courses/" + courseId);
};
export const unenrollFromCourse = async (courseId: string) => {
  await axiosWithCredentials.delete(USERS_API + "/current/courses/" + courseId);
};
