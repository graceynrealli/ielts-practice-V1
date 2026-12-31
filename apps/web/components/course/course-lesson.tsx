"use client";

import { newQuizSeed, openCourseLessons, type CourseDeck, type CourseLesson, type CourseProgress, type Difficulty } from "@ielts/shared";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { saveCourseCards } from "../../lib/course-client";
import { refreshActivity, reportTotalXp } from "../../lib/use-activity";
import { CardsDone } from "./cards-done";
import { CardsScreen } from "./cards-screen";
import { DifficultyPicker } from "./difficulty-picker";
import { LessonPanel } from "./lesson-panel";
import { QuizScreen } from "./quiz-screen";
import type { Save } from "./save-line";
import { StudyTopBar } from "./study-top-bar";
import { useCourseProgressState } from "./use-course-progress-state";
import "./course.css";

type View =
  | { name: "panel" }
  | { name: "cards"; run: number }
  | { name: "done" }
  | { name: "difficulty" }
  | { name: "quiz"; difficulty: Difficulty; seed: number };

const viewFor = (mode: string | null): View =>
  mode === "cards" ? { name: "cards", run: 0 } : mode === "quiz" ? { name: "difficulty" } : { name: "panel" };

const LessonStudy = ({ lesson, deck, mode, reversed }: { lesson: CourseLesson; deck: CourseDeck; mode: string | null; reversed: boolean }) => {
  const { loaded, progress, reload } = useCourseProgressState();
  const [view, setView] = useState<View>(() => viewFor(mode));
  const [cardsSave, setCardsSave] = useState<Save>({ status: "saving" });
  // Cards finished in this visit; the loaded progress does not know it yet.
  const [finished, setFinished] = useState(false);

  const saved = progress.find((p) => p.lessonId === lesson.id);
  const mine: CourseProgress = { lessonId: lesson.id, passed: saved?.passed ?? [], cardsDone: finished || (saved?.cardsDone ?? false) };
  const deckHref = `/course/${lesson.deckId}`;

  if (!loaded) return <p className="sub" role="status">Đang tải…</p>;
  // Without progress (failed load, expired session) nothing is locked here; the server still refuses the XP.
  if (loaded.status === "ok" && !finished && !openCourseLessons(deck.lessons, progress).has(lesson.id)) {
    return (
      <section className="card course-done">
        <h1>Bài này chưa mở</h1>
        <p className="sub">Học hết thẻ của bài trước đã.</p>
        <Link className="btn btn-block" href={deckHref}>Về đường học</Link>
      </section>
    );
  }

  const finishCards = async () => {
    setView({ name: "done" });
    setCardsSave({ status: "saving" });
    const result = await saveCourseCards(lesson.id, lesson.version);
    // Signed out nothing is stored, but the quiz still opens for this visit.
    if (result.status === "ok" || result.status === "signed-out") setFinished(true);
    if (result.status === "ok") {
      reportTotalXp(result.data.totalXp);
      refreshActivity(); // streak and counts
    }
    setCardsSave(result.status === "ok" ? { status: "saved", xp: result.data.xpAwarded } : { status: result.status });
  };

  if (view.name === "cards") return <CardsScreen key={view.run} lesson={lesson} reversed={reversed} onDone={() => void finishCards()} />;
  if (view.name === "quiz") {
    return (
      <QuizScreen key={view.seed} lesson={lesson} difficulty={view.difficulty} seed={view.seed}
        onAgain={() => setView({ ...view, seed: newQuizSeed() })} />
    );
  }

  const title = `${lesson.deckTitle} · Bài ${lesson.order}`;
  return (
    <>
      <StudyTopBar title={title} closeHref={deckHref} closeLabel="Về đường học" back={view.name === "panel"} />
      {view.name === "done" ? (
        <CardsDone save={cardsSave} deckId={lesson.deckId} canPractice={mine.cardsDone}
          onPractice={() => setView({ name: "difficulty" })} onReview={() => setView({ name: "cards", run: Date.now() })} onRetry={() => void finishCards()} />
      ) : view.name === "difficulty" && mine.cardsDone ? (
        <DifficultyPicker passed={mine.passed} onStart={(difficulty) => setView({ name: "quiz", difficulty, seed: newQuizSeed() })} />
      ) : (
        <>
          {loaded.status === "failed" ? <p role="alert">Không tải được tiến độ. <button type="button" className="chip" onClick={reload}>Thử lại</button></p> : null}
          {loaded.status === "signed-out" ? <p role="note" className="muted">Đăng nhập để lưu tiến độ và nhận XP.</p> : null}
          <div className="card">
            <LessonPanel lesson={{ id: lesson.id, order: lesson.order, title: lesson.title, cardCount: lesson.cards.length }} deckTitle={lesson.deckTitle} progress={mine} />
          </div>
        </>
      )}
    </>
  );
};

export const CourseLessonScreen = ({ lesson, deck }: { lesson: CourseLesson; deck: CourseDeck }) => {
  const params = useSearchParams();
  const mode = params.get("mode");
  const reversed = params.get("dir") === "reverse";
  return (
    <div className="course-page">
      {/* A link to another mode of the same lesson starts that screen afresh. */}
      <LessonStudy key={params.toString()} lesson={lesson} deck={deck} mode={mode} reversed={reversed} />
    </div>
  );
};
