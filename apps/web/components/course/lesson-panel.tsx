"use client";

import { COURSE_MAX_STARS, DIFFICULTIES, courseStars, type CourseProgress } from "@ielts/shared";
import Link from "next/link";
import { useState } from "react";
import { CardsIcon, HeadphonesIcon, LockIcon, MicIcon, PenIcon, StarIcon } from "../icons";
import "./course.css";

export interface PanelLesson {
  id: string;
  order: number;
  title: string;
  cardCount: number;
}

const Soon = ({ name, icon }: { name: string; icon: React.ReactNode }) => (
  <div className="course-tile course-tile-off" aria-disabled="true">
    <span className="course-tile-top">{icon}<span>Sắp có</span></span>
    <strong>{name}</strong>
  </div>
);

/** The study choices of one lesson, on the path (sheet or side column) and on the lesson page. */
export const LessonPanel = ({ lesson, deckTitle, progress }: { lesson: PanelLesson; deckTitle: string; progress: CourseProgress | undefined }) => {
  const [reversed, setReversed] = useState(false);
  const cardsDone = progress?.cardsDone ?? false;
  const cardsHref = `/course/lessons/${lesson.id}?mode=cards${reversed ? "&dir=reverse" : ""}`;
  const quiz = (
    <>
      <span className="course-tile-top"><PenIcon />{cardsDone ? <span>{progress?.passed.length ?? 0}/{DIFFICULTIES.length}</span> : <LockIcon />}</span>
      <strong>Bài tập</strong>
    </>
  );

  return (
    <div className="course-panel">
      <div className="course-panel-head">
        <div>
          <h2 id={`lesson-${lesson.id}`}>Bài {lesson.order} · {lesson.title}</h2>
          <span className="sub">{deckTitle}</span>
        </div>
        <span className="course-stars"><StarIcon /><span>{courseStars(progress)}/{COURSE_MAX_STARS}</span></span>
      </div>
      <div className="course-tiles">
        <Link className="course-tile course-tile-main" href={cardsHref}>
          <span className="course-tile-top"><CardsIcon /><span>{cardsDone ? 1 : 0}/1</span></span>
          <strong>Học thẻ</strong>
        </Link>
        {cardsDone ? (
          <Link className="course-tile" href={`/course/lessons/${lesson.id}?mode=quiz`}>{quiz}</Link>
        ) : (
          <div className="course-tile course-tile-off" aria-disabled="true">{quiz}</div>
        )}
        <Soon name="Nghe viết" icon={<HeadphonesIcon />} />
        <Soon name="Luyện nói" icon={<MicIcon />} />
      </div>
      {cardsDone ? null : <p className="sub">Xem hết thẻ để mở Bài tập</p>}
      <div className="course-direction">
        <strong>Hướng học</strong>
        <div className="course-seg" role="group" aria-label="Hướng học">
          <button type="button" aria-pressed={!reversed} onClick={() => setReversed(false)}>Từ → Nghĩa</button>
          <button type="button" aria-pressed={reversed} onClick={() => setReversed(true)}>Nghĩa → Từ</button>
        </div>
      </div>
      <Link className="btn btn-block" href={cardsHref}>Học thẻ · {lesson.cardCount} thẻ</Link>
    </div>
  );
};
