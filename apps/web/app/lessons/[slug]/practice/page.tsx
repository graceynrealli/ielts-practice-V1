import { difficultySummary } from "@ielts/shared";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LevelPicker } from "../../../../components/practice/level-picker";
import { fetchLesson } from "../../../../lib/api";

export const dynamic = "force-dynamic";

/** Level picker (AC2): up to three cards, empty levels hidden. The old path keeps working: it lands here. */
const PickerPage = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  let lesson;
  try {
    lesson = await fetchLesson(slug);
  } catch {
    return (
      <div className="lv-wrap">
        <p className="empty" role="alert">Chưa tải được bài này. Kiểm tra mạng rồi thử lại.</p>
        <Link href={`/lessons/${encodeURIComponent(slug)}/practice`} className="btn" prefetch={false}>Thử lại</Link>
        <Link href="/roadmap" className="btn btn-secondary">Về lộ trình</Link>
      </div>
    );
  }
  if (!lesson) {
    return (
      <div className="lv-wrap">
        <p className="empty">Không tìm thấy bài này.</p>
        <Link href="/roadmap" className="btn">Về lộ trình</Link>
      </div>
    );
  }
  const summary = difficultySummary(lesson).filter((s) => s.questions > 0);
  // No exercises: nothing to pick, the lesson page has no "Luyện tập" button either (AC5).
  if (summary.length === 0) redirect(`/lessons/${lesson.slug}`);
  return <LevelPicker lessonId={lesson.id} slug={lesson.slug} title={lesson.title} summary={summary} />;
};

export default PickerPage;
