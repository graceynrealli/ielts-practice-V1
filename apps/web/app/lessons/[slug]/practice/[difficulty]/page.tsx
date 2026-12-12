import { difficultySchema, exercisesForDifficulty, nextLessonSlug } from "@ielts/shared";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PracticeWithSave } from "../../../../../components/practice/practice-with-save";
import { fetchLesson, fetchRoadmap } from "../../../../../lib/api";

export const dynamic = "force-dynamic";

const LevelPracticePage = async ({ params }: { params: Promise<{ slug: string; difficulty: string }> }) => {
  const { slug, difficulty: raw } = await params;
  const lesson = await fetchLesson(slug).catch(() => undefined);
  if (lesson === undefined) {
    return (
      <div className="lv-wrap">
        <p className="empty" role="alert">Chưa tải được bài này. Kiểm tra mạng rồi thử lại.</p>
        <Link href={`/lessons/${encodeURIComponent(slug)}/practice/${encodeURIComponent(raw)}`} className="btn" prefetch={false}>Thử lại</Link>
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
  const difficulty = difficultySchema.safeParse(raw);
  const picked = difficulty.success ? exercisesForDifficulty(lesson, difficulty.data) : null;
  // Unknown or empty level: back to the picker, which lists only the levels that exist.
  if (!difficulty.success || !picked || picked.exercises.every((e) => e.items.length === 0)) {
    redirect(`/lessons/${lesson.slug}/practice`);
  }
  // "Bài tiếp theo" is a nicety: if the roadmap cannot be loaded, the result screen offers "Về lộ trình".
  let nextSlug: string | null = null;
  try {
    for (const track of lesson.tracks) {
      nextSlug = nextLessonSlug(await fetchRoadmap(track), lesson.id);
      if (nextSlug) break;
    }
  } catch {
    nextSlug = null;
  }
  return <PracticeWithSave lesson={lesson} difficulty={difficulty.data} exercises={picked.exercises} indexMap={picked.indexMap} nextSlug={nextSlug} />;
};

export default LevelPracticePage;
