import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionView } from "../../../components/lesson-sections";
import { fetchLesson } from "../../../lib/api";

export const dynamic = "force-dynamic";

const LessonPage = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const lesson = await fetchLesson((await params).slug);
  if (!lesson) notFound();

  const questionCount = lesson.exercises.reduce((sum, ex) => sum + ex.items.length, 0);

  return (
    <article>
      <Link href="/roadmap" className="back">← Lộ trình</Link>
      <h1>{lesson.title}</h1>
      {lesson.sections.map((section, index) => (
        <SectionView key={index} section={section} />
      ))}
      {questionCount > 0 && (
        <section className="block">
          <h2>Bài tập</h2>
          <p>{lesson.exercises.length} cấp, {questionCount} câu.</p>
          <Link href={`/lessons/${lesson.slug}/practice`} className="btn">Làm bài tập</Link>
        </section>
      )}
    </article>
  );
};

export default LessonPage;
