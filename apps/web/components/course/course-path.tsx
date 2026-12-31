"use client";

import { COURSE_MAX_STARS, courseStars, deckPercentDone, type CourseDeck } from "@ielts/shared";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { scrollToCurrentNode } from "../../lib/scroll-to-current";
import { BackIcon, CardsIcon, CheckIcon, LockIcon, StarIcon } from "../icons";
import { Mascot } from "../practice/mascot";
import { LessonPanel } from "./lesson-panel";
import { LessonSheet } from "./lesson-sheet";
import { Road, Trees } from "./road";
import { lessonPathStates, type PathState } from "./path-state";
import { useCourseProgressState } from "./use-course-progress-state";
import { useWideScreen } from "./use-wide-screen";
import "./course.css";

const BADGES: Record<PathState, () => React.ReactNode> = { done: CheckIcon, current: CardsIcon, open: CardsIcon, locked: LockIcon };
const STATE_LABELS: Record<PathState, string> = { done: "Đã xong", current: "Đang học", open: "Đã mở", locked: "Chưa mở" };

export const CoursePath = ({ deck }: { deck: CourseDeck }) => {
  const { loaded, progress, reload } = useCourseProgressState();
  const wide = useWideScreen();
  const [selected, setSelected] = useState<string | null>(null);
  const states = lessonPathStates(deck.lessons, progress);
  const percent = deckPercentDone(deck, progress);

  const scrolled = useRef(false);
  useEffect(() => {
    if (scrolled.current || loaded?.status !== "ok") return;
    scrolled.current = true;
    scrollToCurrentNode({ document, window });
  }, [loaded]);

  const chosen = deck.lessons.find((l) => l.id === selected);
  // The side column always shows a lesson: the chosen one, else the one being learnt, else the last.
  const beside = chosen ?? deck.lessons.find((l) => states.get(l.id) === "current") ?? deck.lessons[deck.lessons.length - 1];
  const panel = (lesson: CourseDeck["lessons"][number]) => (
    <LessonPanel key={lesson.id} lesson={lesson} deckTitle={deck.title} progress={progress.find((p) => p.lessonId === lesson.id)} />
  );

  return (
    <div className="course-deck">
      <div className="course-deck-main">
        <div className="course-bar">
          <Link href="/roadmap?track=cefr" className="course-icon-btn" aria-label="Về lộ trình"><BackIcon /></Link>
          <h1>{deck.title}</h1>
        </div>
        <div className="course-deck-head">
          <span className={`course-badge course-badge-${deck.level}`} aria-hidden="true">{deck.level}</span>
          <div>
            <span className="course-eyebrow">TỪ VỰNG CEFR</span>
            <p className="course-counts"><span>{deck.cardCount.toLocaleString("vi-VN")} thẻ</span><span>{deck.lessonCount} bài</span></p>
            <div className="thick" role="progressbar" aria-label="Tiến độ bộ từ" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
              <i style={{ width: `${percent}%` }} />
            </div>
          </div>
        </div>
        {loaded?.status === "signed-out" ? <p role="note" className="muted">Đăng nhập để lưu tiến độ và nhận XP.</p> : null}
        {loaded?.status === "failed" ? (
          <p role="alert">Không tải được tiến độ. <button type="button" className="chip" onClick={reload}>Thử lại</button></p>
        ) : null}
        {loaded ? null : <p className="sub" role="status">Đang tải…</p>}
        <ol className="course-road">
          {deck.lessons.map((lesson, index) => {
            const state = loaded ? (states.get(lesson.id) ?? "locked") : "locked";
            const Badge = BADGES[state];
            const stars = courseStars(progress.find((p) => p.lessonId === lesson.id));
            const side = index % 2 === 0 ? "left" : "right";
            const body = (
              <>
                <span className="course-node-badge" aria-hidden="true"><Badge /></span>
                <strong>Bài {lesson.order}</strong>
                <span className="course-node-topic">{lesson.title}<br />{lesson.cardCount} thẻ</span>
                <span className="course-node-stars"><StarIcon />{stars}/{COURSE_MAX_STARS}</span>
                <span className="sr-only">{STATE_LABELS[state]}</span>
              </>
            );
            return (
              <li key={lesson.id} className={`course-step course-step-${side}`}>
                {index < deck.lessons.length - 1 ? <Road from={side} /> : null}
                {state === "locked" ? (
                  <div className="course-node course-node-locked" data-state={state} aria-disabled="true">{body}</div>
                ) : (
                  <button type="button" className={`course-node course-node-${state}`} data-state={state} aria-current={wide && beside?.id === lesson.id ? "true" : undefined} onClick={() => setSelected(lesson.id)}>
                    {body}
                  </button>
                )}
                {state === "current" ? <span className="course-decor" aria-hidden="true"><Mascot mood="happy" size={96} /></span> : index % 3 === 2 ? <span className="course-decor" aria-hidden="true"><Trees /></span> : null}
              </li>
            );
          })}
        </ol>
      </div>
      {wide && loaded && beside ? <aside className="course-aside card">{panel(beside)}</aside> : null}
      {!wide && chosen ? (
        <LessonSheet labelledBy={`lesson-${chosen.id}`} onClose={() => setSelected(null)}>{panel(chosen)}</LessonSheet>
      ) : null}
    </div>
  );
};
