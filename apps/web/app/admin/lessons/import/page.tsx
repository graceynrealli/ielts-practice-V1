import { redirect } from "next/navigation";

/** Lessons and decks are imported on one screen now (FEAT-038 AC16). */
const OldLessonImportPage = () => redirect("/admin/courses/grammar/import");

export default OldLessonImportPage;
