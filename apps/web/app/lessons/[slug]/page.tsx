import type { Section } from "@ielts/shared";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InlineText } from "../../../components/inline-text";
import { fetchLesson } from "../../../lib/api";

export const dynamic = "force-dynamic";

const SectionView = ({ section }: { section: Section }) => {
  switch (section.type) {
    case "text":
      return (
        <section className="block">
          {section.title && <h2>{section.title}</h2>}
          <p className="prose"><InlineText text={section.body} /></p>
        </section>
      );
    case "table":
      return (
        <section className="block">
          {section.title && <h2>{section.title}</h2>}
          <div className="table-scroll">
            <table>
              <thead><tr>{section.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {section.rows.map((row, i) => (
                  <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      );
    case "example":
      return (
        <div className="example">
          <p className="en">{section.en}</p>
          <p className="vi">{section.vi}</p>
          {section.note && <p className="note">{section.note}</p>}
        </div>
      );
    case "tip":
      return (
        <aside className={`tip tip-${section.kind}`}>
          {section.title && <strong>{section.title}</strong>}
          <p className="prose"><InlineText text={section.body} /></p>
        </aside>
      );
  }
};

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
