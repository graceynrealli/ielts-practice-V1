"use client";

import { COURSE_MAX_STARS, courseStars, openCourseLessons, type CourseDeck, type CourseProgress } from "@ielts/shared";
import Link from "next/link";
import { useEffect, useState } from "react";
import { loadCourseProgress, type Saved } from "../../lib/course-client";
import "./course.css";

export const CoursePath = ({ deck }: { deck: CourseDeck }) => {
  const [loaded, setLoaded] = useState<Saved<CourseProgress[]> | null>(null);
  const load = () => {
    setLoaded(null);
    void loadCourseProgress().then(setLoaded);
  };
  useEffect(load, []);

  const progress = loaded?.status === "ok" ? loaded.data : [];
  const open = openCourseLessons(deck.lessons, progress);

  return (
    <div className="course-page">
      <Link href="/roadmap?track=cefr" className="stat-chip back">← Lộ trình</Link>
      <h1>{deck.title}</h1>
      <p className="sub">{deck.cardCount} thẻ · {deck.lessonCount} bài</p>
      {loaded?.status === "failed" ? (
        <p role="alert">Không tải được tiến độ. <button type="button" className="chip" onClick={load}>Thử lại</button></p>
      ) : null}
      <ol className="course-list">
        {deck.lessons.map((lesson) => {
          const stars = courseStars(progress.find((p) => p.lessonId === lesson.id));
          const body = (
            <>
              <span className="course-badge" aria-hidden="true">{lesson.order}</span>
              <span>
                <strong>{lesson.title}</strong>
                <span className="sub">{lesson.cardCount} thẻ · ★ {stars}/{COURSE_MAX_STARS}</span>
              </span>
            </>
          );
          return (
            <li key={lesson.id}>
              {loaded && open.has(lesson.id) ? (
                <Link className="card course-row" href={`/course/lessons/${lesson.id}`}>{body}</Link>
              ) : (
                <div className="card course-row course-locked" aria-disabled="true">
                  {body}
                  <span className="course-lock">{loaded ? "Chưa mở" : "Đang tải…"}</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
};
