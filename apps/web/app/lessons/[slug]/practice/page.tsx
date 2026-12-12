import { nextLessonSlug } from "@ielts/shared";
import { Nunito } from "next/font/google";
import Link from "next/link";
import { PracticeWithSave } from "../../../../components/practice/practice-with-save";
import { fetchLesson, fetchRoadmap } from "../../../../lib/api";

// Rounded game-style font for the practice route only; system-ui is the fallback.
const nunito = Nunito({ subsets: ["latin", "vietnamese"], weight: ["600", "700", "800", "900"], display: "swap", variable: "--font-nunito" });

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
  return <div className={nunito.variable}><PracticeWithSave lesson={lesson} nextSlug={nextSlug} /></div>;
};

export default PracticePage;
