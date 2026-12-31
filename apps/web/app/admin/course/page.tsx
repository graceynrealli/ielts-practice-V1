import { redirect } from "next/navigation";

/** The old address of the card course (FEAT-038 AC2). */
const OldCoursePage = () => redirect("/admin/courses/cefr");

export default OldCoursePage;
