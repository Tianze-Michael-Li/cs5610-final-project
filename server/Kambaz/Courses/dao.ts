import model from "./model";
import Enrollment from "../Enrollments/model";
import Module from "../Modules/model";
import Assignment from "../Assignments/model";
import Quiz from "../Quizzes/model";
import Attempt from "../Attempts/model";

export default function CoursesDao() {
  const findAllCourses = () => model.find();
  const findCoursesForFaculty = (userId: string) => model.find({ owner: userId });
  const findCoursesForEnrolledUser = async (userId: string) => {
    const ids = await Enrollment.distinct("course", { user: userId });
    return model.find({ _id: { $in: ids } });
  };
  const createCourse = (fields: Record<string, unknown>, owner: string) => model.create({ ...fields, owner });
  const updateCourse = (id: string, fields: Record<string, unknown>) =>
    model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true });
  const deleteCourse = async (id: string) => {
    await Promise.all([
      Enrollment.deleteMany({ course: id }), Module.deleteMany({ course: id }),
      Assignment.deleteMany({ course: id }), Quiz.deleteMany({ course: id }),
      Attempt.deleteMany({ course: id }),
    ]);
    await model.deleteOne({ _id: id });
  };
  return { findAllCourses, findCoursesForFaculty, findCoursesForEnrolledUser, createCourse, updateCourse, deleteCourse };
}
