import { CourseNewPlacedLesson } from "../../../../../../components/admin/course-editor";

export const metadata = { title: "Thêm bài thẻ" };

const NewCardLessonPage = async ({ params }: { params: Promise<{ courseId: string }> }) => <CourseNewPlacedLesson programId={(await params).courseId} />;

export default NewCardLessonPage;
