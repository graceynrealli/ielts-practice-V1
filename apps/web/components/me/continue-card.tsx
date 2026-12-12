import type { NextLesson } from "@ielts/shared";
import Link from "next/link";
import { LEVEL_LABELS } from "../../lib/tracks";

export const ContinueCard = ({ next }: { next: NextLesson }) => {
  if (next.kind === "done") {
    return (
      <div className="me-card">
        <h2>Học tiếp</h2>
        <p>Bạn đã học hết các bài hiện có!</p>
      </div>
    );
  }
  return (
    <div className="me-card">
      <h2>Học tiếp</h2>
      <p>
        <strong>{next.lesson.title}</strong>
        <br />
        <span className="muted">{LEVEL_LABELS[next.level]}</span>
      </p>
      <Link className="btn" href={`/lessons/${next.lesson.slug}`}>
        {next.kind === "continue" ? "Học tiếp" : "Bắt đầu học"}
      </Link>
    </div>
  );
};
