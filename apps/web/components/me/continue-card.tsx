import type { NextLesson } from "@ielts/shared";
import Link from "next/link";
import { LEVEL_LABELS } from "../../lib/tracks";
import { Mascot } from "../practice/mascot";

export const ContinueCard = ({ next }: { next: NextLesson }) => {
  if (next.kind === "done") {
    return (
      <div className="card hero-card">
        <Mascot mood="cheer" size={56} />
        <div className="t">
          <b>Học tiếp</b>
          <p className="sub">Bạn đã học hết các bài hiện có!</p>
        </div>
      </div>
    );
  }
  return (
    <div className="continue">
      <div className="card hero-card">
        <Mascot mood="happy" size={56} />
        <div className="t">
          <b>Học tiếp</b>
          <p className="sub">{next.lesson.title}</p>
          <p className="sub">{LEVEL_LABELS[next.level]}</p>
        </div>
      </div>
      <Link className="btn btn-sun btn-block" href={`/lessons/${next.lesson.slug}`}>
        {next.kind === "continue" ? "Học tiếp" : "Bắt đầu học"}
      </Link>
    </div>
  );
};
