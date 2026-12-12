import Link from "next/link";
import { PracticeWithSave } from "../../../../components/practice/practice-with-save";
import { nextLessonSlug } from "../../../../components/practice/practice-state";
import { fetchLesson, fetchRoadmap } from "../../../../lib/api";

export const dynamic = "force-dynamic";

const PracticePage = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const lesson = await fetchLesson((await params).slug);
  if (!lesson) {
    return (
      <div>
        <p className="empty">Không tìm thấy bài này.</p>
        <Link href="/roadmap" className="btn">Về lộ trình</Link>
      </div>
    );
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
  return <PracticeWithSave lesson={lesson} nextSlug={nextSlug} />;
};

export default PracticePage;
