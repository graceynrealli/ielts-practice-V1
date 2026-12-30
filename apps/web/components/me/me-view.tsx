"use client";

import { buildHistory, levelProgress, nextLesson, VN_TZ_OFFSET_MINUTES, type Roadmap } from "@ielts/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { useActivity } from "../../lib/use-activity";
import { WeekDots } from "../week-dots";
import { BlockError, BlockLoading } from "./block-states";
import { ContinueCard } from "./continue-card";
import { HistoryList } from "./history-list";
import { LevelProgressList } from "./level-progress-list";
import { StatCards, XpByDifficulty } from "./stat-cards";
import { useMeData } from "./use-me-data";
import "../roadmap.css";

/** `roadmap` is null when the server could not load it: the blocks that need it show the error state. */
export const MeView = ({ roadmap }: { roadmap: Roadmap | null }) => {
  const router = useRouter();
  const { source, progress, attempts, reload: reloadData } = useMeData();
  const activity = useActivity();
  // Without a roadmap, retrying must reload the server-rendered page, not just the client data.
  const reload = () => (roadmap ? reloadData() : router.refresh());
  const now = useMemo(() => new Date(), [attempts]);

  const firstLesson = roadmap ? nextLesson(roadmap, []) : null;
  const startHref = firstLesson && firstLesson.kind !== "done" ? `/lessons/${firstLesson.lesson.slug}` : null;

  const levels = roadmap && progress.status === "ready" ? levelProgress(roadmap, progress.data) : null;
  const completed = levels ? levels.reduce((sum, l) => sum + l.completed, 0) : null;
  const total = levels ? levels.reduce((sum, l) => sum + l.total, 0) : null;

  return (
    <div className="wmain">
      <div className="me-main">
        <h1>Của tôi</h1>
        {source === "local" ? (
          <p className="banner info">
            Bạn đang học với tư cách khách: tiến độ lưu trên máy này. Đăng nhập (góc trên) để lưu và đồng bộ.
          </p>
        ) : null}

        <StatCards
          streak={activity.streak}
          completed={completed}
          total={total}
          attempts={activity.attemptsCount}
          totalXp={activity.ready ? activity.totalXp : null}
        />
        <XpByDifficulty xp={activity.xpByDifficulty} gameXp={activity.gameXp} />

        {!roadmap || progress.status === "error" ? (
          <BlockError onRetry={reload} />
        ) : progress.status === "loading" ? (
          <BlockLoading label="tiến độ" />
        ) : levels ? (
          <>
            <div className="only-mobile">
              <ContinueCard next={nextLesson(roadmap, progress.data)} />
            </div>
            <LevelProgressList items={levels} />
          </>
        ) : null}

        {!roadmap || attempts.status === "error" ? (
          <BlockError onRetry={reload} />
        ) : attempts.status === "loading" ? (
          <BlockLoading label="lịch sử làm bài" />
        ) : (
          <HistoryList items={buildHistory(attempts.data, roadmap, now)} startHref={startHref} />
        )}

        <p>
          <Link href="/roadmap" className="btn btn-secondary">
            Xem lộ trình
          </Link>
        </p>
      </div>

      <aside className="rail" aria-label="Học tiếp và tuần này">
        {roadmap && progress.status === "ready" ? (
          <div className="only-desktop">
            <ContinueCard next={nextLesson(roadmap, progress.data)} />
          </div>
        ) : null}
        {activity.attemptDates ? (
          <section className="card">
            <h3>Tuần này</h3>
            <WeekDots dates={activity.attemptDates} now={now} tzOffsetMinutes={VN_TZ_OFFSET_MINUTES} />
          </section>
        ) : null}
      </aside>
    </div>
  );
};
