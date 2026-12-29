"use client";

import { nextLesson, type Roadmap } from "@ielts/shared";
import Link from "next/link";
import { LEVEL_LABELS } from "../lib/tracks";
import { Mascot } from "./practice/mascot";
import { useProgress } from "./progress-provider";
import "./roadmap.css";

/** AC6: one "Học tiếp" card and button next to the roadmap. */
export const ContinueButton = ({ roadmap }: { roadmap: Roadmap }) => {
  const { ready, byLesson } = useProgress();
  // Hold the place of the card while progress loads, so the list below does not jump down.
  if (!ready) return <div className="continue-wait" aria-hidden="true" />;
  const next = nextLesson(roadmap, [...byLesson.values()]);
  if (next.kind === "done") {
    return (
      <div className="card hero-card">
        <Mascot mood="cheer" size={56} />
        <p className="t">Bạn đã học hết các bài hiện có!</p>
      </div>
    );
  }
  return (
    <div className="continue">
      <div className="card hero-card">
        <Mascot mood="happy" size={72} />
        <div className="t">
          <b className="eyebrow">Học tiếp</b>
          <p className="sub">{next.lesson.title}</p>
          <p className="sub">{LEVEL_LABELS[next.level]}</p>
        </div>
      </div>
      <Link className="btn btn-sun btn-block" href={`/lessons/${next.lesson.slug}`}>
        Học tiếp<span className="sr-only">: {next.lesson.title}</span>
      </Link>
    </div>
  );
};
