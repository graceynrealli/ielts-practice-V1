"use client";

import { levelProgress, type Level, type Roadmap } from "@ielts/shared";
import { levelProgressLabel } from "../lib/me-data";
import { LEVEL_LABELS } from "../lib/tracks";
import { useProgress } from "./progress-provider";

/** AC6: "x/y bài hoàn thành" in each level title; shows the title alone until progress is known. */
export const LevelHeading = ({ roadmap, level }: { roadmap: Roadmap; level: Level }) => {
  const { ready, byLesson } = useProgress();
  const item = levelProgress(roadmap, [...byLesson.values()]).find((p) => p.level === level);
  return (
    <h2>
      {LEVEL_LABELS[level]}
      {ready && item && item.total > 0 ? (
        <span className="level-count"> · {levelProgressLabel(item.completed, item.total)} bài hoàn thành</span>
      ) : null}
    </h2>
  );
};
