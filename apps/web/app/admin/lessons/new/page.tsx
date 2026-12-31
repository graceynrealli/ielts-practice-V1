import { redirect } from "next/navigation";
import { DEFAULT_COURSE, NEW_UNIT, unitPath } from "../../../../lib/editor-steps";

const NewLessonPage = () => redirect(`${unitPath(DEFAULT_COURSE, NEW_UNIT)}/info`);

export default NewLessonPage;
