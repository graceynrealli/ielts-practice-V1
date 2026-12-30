import { notFound } from "next/navigation";
import { CourseLessonScreen } from "../../../../components/course/course-lesson";
import { fetchCourseLesson } from "../../../../lib/api";

export const revalidate = 60;
export const generateStaticParams = (): { lessonId: string }[] => [];

const CourseLessonPage = async ({ params }: { params: Promise<{ lessonId: string }> }) => {
  const lesson = await fetchCourseLesson((await params).lessonId);
  if (!lesson) notFound();
  return <CourseLessonScreen lesson={lesson} />;
};

export default CourseLessonPage;
