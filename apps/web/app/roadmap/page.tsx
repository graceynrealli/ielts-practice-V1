import Link from "next/link";
import { fetchRoadmap } from "../../lib/api";
import { ContinueButton } from "../../components/continue-button";
import { LessonRow } from "../../components/lesson-row";
import { LevelHeading } from "../../components/level-heading";
import { ProgressProvider } from "../../components/progress-provider";
import { TRACK_LABELS, TRACK_ORDER, parseTrack } from "../../lib/tracks";

export const dynamic = "force-dynamic";

const RoadmapPage = async ({ searchParams }: { searchParams: Promise<{ track?: string | string[] }> }) => {
  const track = parseTrack((await searchParams).track);
  const roadmap = await fetchRoadmap(track);

  return (
    <ProgressProvider>
      <h1>Lộ trình học</h1>
      <nav className="tabs" aria-label="Chọn lộ trình">
        {TRACK_ORDER.map((t) => (
          <Link key={t} href={`/roadmap?track=${t}`} className={t === track ? "tab tab-active" : "tab"} aria-current={t === track ? "page" : undefined}>
            {TRACK_LABELS[t]}
          </Link>
        ))}
      </nav>
      {roadmap.levels.length > 0 ? <ContinueButton roadmap={roadmap} /> : null}

      {roadmap.levels.length === 0 ? (
        <p className="empty">Lộ trình {TRACK_LABELS[track]} đang được soạn. Bạn quay lại sau nhé.</p>
      ) : (
        roadmap.levels.map(({ level, lessons }) => (
          <section key={level} className="level">
            <LevelHeading roadmap={roadmap} level={level} />
            <ul className="lessons">
              {lessons.map((lesson) => (
                <LessonRow key={lesson.id} lesson={lesson} />
              ))}
            </ul>
          </section>
        ))
      )}
    </ProgressProvider>
  );
};

export default RoadmapPage;
