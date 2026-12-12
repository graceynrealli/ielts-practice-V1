"use client";

import { nextLesson, type Roadmap } from "@ielts/shared";
import Link from "next/link";
import { useProgress } from "./progress-provider";

/** AC6: one "Học tiếp" button at the top of the roadmap. */
export const ContinueButton = ({ roadmap }: { roadmap: Roadmap }) => {
  const { ready, byLesson } = useProgress();
  if (!ready) return null;
  const next = nextLesson(roadmap, [...byLesson.values()]);
  if (next.kind === "done") return <p className="muted">Bạn đã học hết các bài hiện có!</p>;
  return (
    <p>
      <Link className="btn" href={`/lessons/${next.lesson.slug}`}>
        Học tiếp: {next.lesson.title}
      </Link>
    </p>
  );
};
