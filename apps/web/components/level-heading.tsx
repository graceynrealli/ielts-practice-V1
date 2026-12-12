"use client";

import { levelProgress, levelProgressLabel, type Level, type Roadmap } from "@ielts/shared";
import { LEVEL_LABELS } from "../lib/tracks";
import { useProgress } from "./progress-provider";

/** AC6: "x/y bài hoàn thành" in each level banner; shows the title alone until progress is known. */
export const LevelHeading = ({ roadmap, level }: { roadmap: Roadmap; level: Level }) => {
  const { ready, byLesson } = useProgress();
  const item = levelProgress(roadmap, [...byLesson.values()]).find((p) => p.level === level);
  return (
    <div className="unit">
      <h2>{LEVEL_LABELS[level]}</h2>
      {ready && item && item.total > 0 ? <span className="level-count">{levelProgressLabel(item.completed, item.total)} bài hoàn thành</span> : null}
    </div>
  );
};
