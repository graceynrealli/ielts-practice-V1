import { CoursePreview } from "../../../../../components/admin/course-preview";

export const metadata = { title: "Bài từ vựng" };

const CourseLessonPage = async ({ params }: { params: Promise<{ id: string }> }) => <CoursePreview id={(await params).id} />;

export default CourseLessonPage;
