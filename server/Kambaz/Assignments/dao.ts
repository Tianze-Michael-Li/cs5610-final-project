import model from "./model";
export default function AssignmentsDao() {
  const findAssignmentsForCourse = (course: string) => model.find({ course });
  const findAssignmentById = (id: string) => model.findById(id);
  const createAssignment = (course: string, fields: Record<string, unknown>) => model.create({ ...fields, course });
  const updateAssignment = (id: string, fields: Record<string, unknown>) =>
    model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true });
  const deleteAssignment = (id: string) => model.deleteOne({ _id: id });
  return { findAssignmentsForCourse, findAssignmentById, createAssignment, updateAssignment, deleteAssignment };
}
