"use client";

import { levelProgress, nextLesson, type Roadmap } from "@ielts/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { buildHistory } from "../../lib/me-data";
import { BlockError, BlockLoading } from "./block-states";
import { ContinueCard } from "./continue-card";
import { HistoryList } from "./history-list";
import { LevelProgressList } from "./level-progress-list";
import { Streak } from "./streak";
import { useMeData } from "./use-me-data";

/** `roadmap` is null when the server could not load it: the blocks that need it show the error state. */
export const MeView = ({ roadmap }: { roadmap: Roadmap | null }) => {
  const router = useRouter();
  const { source, progress, attempts, guestAttempts, reload: reloadData } = useMeData();
  // Without a roadmap, retrying must reload the server-rendered page, not just the client data.
  const reload = () => (roadmap ? reloadData() : router.refresh());
  const now = useMemo(() => new Date(), [attempts]);

  const firstLesson = roadmap ? nextLesson(roadmap, []) : null;
  const startHref = firstLesson && firstLesson.kind !== "done" ? `/lessons/${firstLesson.lesson.slug}` : null;

  return (
    <>
      <h1>Của tôi</h1>
      {source === "local" ? (
        <p className="muted">
          Bạn đang học với tư cách khách: tiến độ lưu trên máy này. Đăng nhập (góc trên) để lưu và đồng bộ.
        </p>
      ) : null}

      <Streak source={source} guestAttempts={guestAttempts} />

      {!roadmap || progress.status === "error" ? (
        <BlockError onRetry={reload} />
      ) : progress.status === "loading" ? (
        <BlockLoading label="tiến độ" />
      ) : (
        <>
          <ContinueCard next={nextLesson(roadmap, progress.data)} />
          <LevelProgressList items={levelProgress(roadmap, progress.data)} />
        </>
      )}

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
    </>
  );
};
