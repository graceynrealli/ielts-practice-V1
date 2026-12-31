import { redirect } from "next/navigation";

/** The two XP forms moved to their own screens (FEAT-038); old links land on the lesson one. */
const XpPage = () => redirect("/admin/xp/lessons");

export default XpPage;
