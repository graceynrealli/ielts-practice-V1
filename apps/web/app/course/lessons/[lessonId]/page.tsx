import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CourseLessonScreen } from "../../../../components/course/course-lesson";
import { fetchCourseDeck, fetchCourseLesson } from "../../../../lib/api";

export const revalidate = 60;
export const generateStaticParams = (): { lessonId: string }[] => [];

const CourseLessonPage = async ({ params }: { params: Promise<{ lessonId: string }> }) => {
  const lesson = await fetchCourseLesson((await params).lessonId);
  if (!lesson) notFound();
  const deck = await fetchCourseDeck(lesson.deckId);
  if (!deck) notFound();
  // The mode is in the query string, which only the browser reads, so the page stays cached.
  return (
    <Suspense fallback={<p className="sub">Đang tải…</p>}>
      <CourseLessonScreen lesson={lesson} deck={deck} />
    </Suspense>
  );
};

export default CourseLessonPage;
