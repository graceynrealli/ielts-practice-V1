import { redirect } from "next/navigation";

/** Lessons and decks are imported on one screen now (FEAT-038 AC16). */
const OldDeckImportPage = () => redirect("/admin/courses/cefr/import");

export default OldDeckImportPage;
