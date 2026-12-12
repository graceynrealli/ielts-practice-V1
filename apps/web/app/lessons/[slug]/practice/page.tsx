import Link from "next/link";
import { PracticeShell } from "../../../../components/practice/practice-shell";
import { fetchLesson } from "../../../../lib/api";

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
  return <PracticeShell lesson={lesson} />;
};

export default PracticePage;
