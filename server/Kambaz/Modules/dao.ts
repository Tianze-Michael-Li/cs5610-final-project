import model from "./model";
export default function ModulesDao() {
  const findModulesForCourse = (course: string) => model.find({ course });
  const findModuleById = (id: string) => model.findById(id);
  const createModule = (course: string, fields: Record<string, unknown>) => model.create({ ...fields, course });
  const updateModule = (id: string, fields: Record<string, unknown>) =>
    model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true });
  const deleteModule = (id: string) => model.deleteOne({ _id: id });
  return { findModulesForCourse, findModuleById, createModule, updateModule, deleteModule };
}
