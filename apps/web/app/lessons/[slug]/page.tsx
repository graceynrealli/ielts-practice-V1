import { notFound } from "next/navigation";
import { LessonViewer } from "../../../components/lesson-viewer";
import { fetchLesson } from "../../../lib/api";
import { LEVEL_LABELS } from "../../../lib/tracks";

export const dynamic = "force-dynamic";

const LessonPage = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const lesson = await fetchLesson((await params).slug);
  if (!lesson) notFound();

  const questions = lesson.exercises.reduce((sum, ex) => sum + ex.items.length, 0);

  return (
    <LessonViewer
      slug={lesson.slug}
      title={lesson.title}
      levelLabel={LEVEL_LABELS[lesson.level]}
      sections={lesson.sections}
      practice={questions > 0 ? { levels: lesson.exercises.length, questions } : null}
    />
  );
};

export default LessonPage;
