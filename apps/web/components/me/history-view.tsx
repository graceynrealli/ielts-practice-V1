"use client";

import { buildHistory, nextLesson, type Roadmap } from "@ielts/shared";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { openPassIds } from "../../lib/open-pass";
import { BlockError, BlockLoading } from "./block-states";
import { HistoryList } from "./history-list";
import { SubPage } from "./sub-page";
import { useMeData } from "./use-me-data";

export const HistoryView = ({ roadmap }: { roadmap: Roadmap | null }) => {
  const router = useRouter();
  const { attempts, progress, reload } = useMeData();
  const now = useMemo(() => new Date(), [attempts]);
  const first = roadmap ? nextLesson(roadmap, []) : null;

  return (
    <SubPage title="Lịch sử làm bài">
      {!roadmap || attempts.status === "error" ? (
        <BlockError onRetry={roadmap ? reload : () => router.refresh()} />
      ) : attempts.status === "loading" || progress.status === "loading" ? (
        <BlockLoading label="lịch sử làm bài" />
      ) : (
        <HistoryList openPasses={openPassIds(attempts.data, progress.status === "ready" ? progress.data : [])} items={buildHistory(attempts.data, roadmap, now)} startHref={first && first.kind !== "done" ? `/lessons/${first.lesson.slug}` : null} />
      )}
    </SubPage>
  );
};
