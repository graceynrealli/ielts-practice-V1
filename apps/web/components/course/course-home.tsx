"use client";

import { deckPercentDone, levelSchema, type CourseDeckSummary, type Level } from "@ielts/shared";
import Link from "next/link";
import { ChevronRightIcon, LockIcon } from "../icons";
import { Mascot } from "../practice/mascot";
import { useCourseProgressState } from "./use-course-progress-state";
import "./course.css";

/** Levels listed even before they have a deck. */
const PLANNED_LEVELS: readonly Level[] = ["A1", "A2", "B1", "B2"];
const count = (n: number) => n.toLocaleString("vi-VN");

export const CourseHome = ({ decks }: { decks: readonly CourseDeckSummary[] }) => {
  const { loaded, progress } = useCourseProgressState();
  const levels = levelSchema.options.filter((level) => PLANNED_LEVELS.includes(level) || decks.some((d) => d.level === level));
  const openLevels = new Set(decks.map((d) => d.level)).size;
  const cards = decks.reduce((sum, d) => sum + d.cardCount, 0);

  return (
    <>
      <section className="course-hero" aria-label="Từ vựng CEFR">
        <div>
          <span className="course-eyebrow">TỪ VỰNG</span>
          <strong>CEFR</strong>
          <span className="sub">{openLevels} cấp đã mở · {count(cards)} thẻ</span>
        </div>
        <Mascot mood="happy" size={124} />
      </section>
      <ul className="course-list course-levels" aria-label="Các bộ từ vựng">
        {levels.flatMap((level) => {
          const open = decks.filter((d) => d.level === level);
          if (open.length === 0) {
            return [
              <li key={level}>
                <div className="card course-row course-locked">
                  <span className={`course-badge course-badge-${level}`} aria-hidden="true">{level}</span>
                  <span><strong>Từ vựng cơ bản {level}</strong><span className="sub">Sắp có</span></span>
                  <span className="course-row-icon" aria-hidden="true"><LockIcon /></span>
                </div>
              </li>,
            ];
          }
          return open.map((deck) => (
            <li key={deck.id}>
              <Link className="card course-row" href={`/course/${deck.id}`}>
                <span className={`course-badge course-badge-${level}`} aria-hidden="true">{level}</span>
                <span>
                  <strong>{deck.title}</strong>
                  <span className="sub">
                    {`${count(deck.cardCount)} thẻ · ${deck.lessonCount} bài${loaded?.status === "ok" ? ` · đã học ${deckPercentDone(deck, progress)}%` : ""}`}
                  </span>
                </span>
                <span className="course-row-icon" aria-hidden="true"><ChevronRightIcon /></span>
              </Link>
            </li>
          ));
        })}
      </ul>
    </>
  );
};
