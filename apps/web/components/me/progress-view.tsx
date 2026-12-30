"use client";

import { levelProgress, type Roadmap } from "@ielts/shared";
import { useRouter } from "next/navigation";
import { BlockError, BlockLoading } from "./block-states";
import { LevelProgressList } from "./level-progress-list";
import { SubPage } from "./sub-page";
import { useMeData } from "./use-me-data";

export const ProgressView = ({ roadmap }: { roadmap: Roadmap | null }) => {
  const router = useRouter();
  const { progress, reload } = useMeData();
  return (
    <SubPage title="Theo trình độ">
      {!roadmap || progress.status === "error" ? (
        <BlockError onRetry={roadmap ? reload : () => router.refresh()} />
      ) : progress.status === "loading" ? (
        <BlockLoading label="tiến độ" />
      ) : (
        <LevelProgressList items={levelProgress(roadmap, progress.data)} />
      )}
    </SubPage>
  );
};
