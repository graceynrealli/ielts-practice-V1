"use client";

import { nextLesson, VN_TZ_OFFSET_MINUTES, type CourseDeckSummary, type Roadmap, type Track } from "@ielts/shared";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { scrollToCurrentNode } from "../lib/scroll-to-current";
import { countToday } from "../lib/week";
import { DEFAULT_TRACK, nodeState, pathOffset, TRACK_HINTS, TRACK_LABELS, TRACK_ORDER } from "../lib/tracks";
import { useActivity } from "../lib/use-activity";
import { ContinueButton } from "./continue-button";
import { CourseHome } from "./course/course-home";
import { SpeakerIcon } from "./icons";
import { LessonRow } from "./lesson-row";
import { LevelHeading } from "./level-heading";
import { useProgress } from "./progress-provider";
import { WeekDots } from "./week-dots";
import "./roadmap.css";

const DAILY_GOAL = 1;

/** Daily goal and week dots show only when attempt dates are really known. */
const Rail = ({ roadmap }: { roadmap: Roadmap }) => {
  const activity = useActivity();
  const now = useMemo(() => new Date(), [activity]);
  const dates = activity.attemptDates;
  const today = dates ? countToday(dates, now, VN_TZ_OFFSET_MINUTES) : 0;
  return (
    <aside className="rail rail-desktop" aria-label="Mục tiêu và chuỗi ngày">
      <div className="only-desktop"><ContinueButton roadmap={roadmap} /></div>
      {dates ? (
        <>
          <section className="card goal">
            <h3><span className="rail-ico rail-ico-sky" aria-hidden="true">🎯</span>Mục tiêu hôm nay</h3>
            <p className="sub">Làm {DAILY_GOAL} bài tập trong ngày ({Math.min(today, DAILY_GOAL)}/{DAILY_GOAL})</p>
            <div className="thick" role="progressbar" aria-valuemin={0} aria-valuemax={DAILY_GOAL} aria-valuenow={Math.min(today, DAILY_GOAL)} aria-valuetext={`${Math.min(today, DAILY_GOAL)} / ${DAILY_GOAL} bài`} aria-label="Mục tiêu hôm nay">
              <i style={{ width: `${(Math.min(today, DAILY_GOAL) / DAILY_GOAL) * 100}%` }} />
            </div>
          </section>
          <section className="card">
            <h3><span className="rail-ico rail-ico-sun" aria-hidden="true">🔥</span>Chuỗi ngày học</h3>
            <WeekDots dates={dates} now={now} tzOffsetMinutes={VN_TZ_OFFSET_MINUTES} />
          </section>
        </>
      ) : null}
    </aside>
  );
};

export const RoadmapView = ({ roadmap, track, decks = [] }: { roadmap: Roadmap; track: Track; decks?: readonly CourseDeckSummary[] }) => {
  const { ready, byLesson } = useProgress();
  const next = ready ? nextLesson(roadmap, [...byLesson.values()]) : null;
  const nextId = next && next.kind !== "done" ? next.lesson.id : null;
  // Published vocabulary decks take the place of the lesson path on the tab that has them (FEAT-031 R4).
  const hasDecks = decks.length > 0;
  const empty = roadmap.levels.length === 0;

  const scrolled = useRef(false);
  useEffect(() => {
    if (hasDecks || scrolled.current || !nextId) return;
    scrolled.current = true;
    scrollToCurrentNode({ document, window });
  }, [hasDecks, nextId]);

  return (
    <div className={hasDecks ? "wmain wmain-full" : "wmain"}>
      <div className="pathbox">
        <h1>Lộ trình học</h1>
        <nav className="tabrow segmented" aria-label="Chọn lộ trình">
          {TRACK_ORDER.map((t) => (
            <Link key={t} href={`/roadmap?track=${t}`} className={t === track ? "tab tab-active" : "tab"} aria-current={t === track ? "page" : undefined}>
              {TRACK_LABELS[t]}
            </Link>
          ))}
        </nav>
        <p className="muted">{TRACK_HINTS[track]}</p>
        {empty || hasDecks ? null : <div className="only-mobile"><ContinueButton roadmap={roadmap} /></div>}
        {hasDecks ? <CourseHome decks={decks} /> : null}
        <Link href="/phat-am" className="card ipa-entry">
          <strong><SpeakerIcon />Phát âm</strong>
          <span className="muted">Bảng IPA: nghe 41 âm và xem cách đặt miệng</span>
        </Link>

        {hasDecks ? null : empty ? (
          <div className="empty">
            <p>Lộ trình {TRACK_LABELS[track]} đang được soạn. Bạn quay lại sau nhé.</p>
            {track === DEFAULT_TRACK ? null : (
              <Link className="btn btn-sun" href={`/roadmap?track=${DEFAULT_TRACK}`}>
                Học lộ trình {TRACK_LABELS[DEFAULT_TRACK]}
              </Link>
            )}
          </div>
        ) : (
          roadmap.levels.map(({ level, lessons }) => (
            <section key={level} className="level">
              <LevelHeading roadmap={roadmap} level={level} />
              <ul className="path">
                {lessons.map((lesson, index) => {
                  const nextEntry = lessons[index + 1];
                  const entry = byLesson.get(lesson.id);
                  const state = ready ? nodeState(entry, lesson.id === nextId) : "todo";
                  return (
                    <LessonRow
                      key={lesson.id}
                      lesson={lesson}
                      state={state}
                      offset={pathOffset(index)}
                      nextOffset={nextEntry ? pathOffset(index + 1) : null}
                      entry={entry}
                      score={entry?.score ?? null}
                      pointer={state === "current"}
                    />
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
      {empty || hasDecks ? null : <Rail roadmap={roadmap} />}
    </div>
  );
};
