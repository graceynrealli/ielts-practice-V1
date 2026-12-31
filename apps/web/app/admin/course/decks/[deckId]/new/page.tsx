import { CourseNewLesson } from "../../../../../../components/admin/course-editor";

export const metadata = { title: "Thêm bài từ vựng" };

const NewCourseLessonPage = async ({ params }: { params: Promise<{ deckId: string }> }) => <CourseNewLesson deckId={(await params).deckId} />;

export default NewCourseLessonPage;
