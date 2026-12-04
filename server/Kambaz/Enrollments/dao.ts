import model from "./model";
export default function EnrollmentsDao() {
  const enrollUserInCourse = (user: string, course: string) =>
    model.updateOne({ user, course }, { $setOnInsert: { user, course } }, { upsert: true, runValidators: true });
  const unenrollUserFromCourse = (user: string, course: string) => model.deleteOne({ user, course });
  return { enrollUserInCourse, unenrollUserFromCourse };
}
