"use client";

import type { RoadmapLesson } from "@ielts/shared";
import Link from "next/link";
import { useProgress } from "./progress-provider";
import { STATUS_LABELS, statusOf } from "../lib/tracks";

export const LessonRow = ({ lesson }: { lesson: RoadmapLesson }) => {
  const { ready, byLesson } = useProgress();
  const entry = byLesson.get(lesson.id);
  const status = statusOf(entry);

  return (
    <li>
      <Link className="lesson-row" href={`/lessons/${lesson.slug}`}>
        <span className="lesson-title">{lesson.title}</span>
        {ready && (
          <span className={`badge badge-${status}`}>
            {STATUS_LABELS[status]}
            {entry?.score != null ? ` · ${entry.score} điểm` : ""}
          </span>
        )}
      </Link>
    </li>
  );
};
