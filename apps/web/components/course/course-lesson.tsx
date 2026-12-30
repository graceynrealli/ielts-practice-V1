"use client";

import {
  COURSE_MAX_STARS, COURSE_PASS_PERCENT, COURSE_POS_LABELS, DIFFICULTIES, DIFFICULTY_LABEL,
  allCardsOpened, buildCourseQuiz, checkAnswer, correctCourseAnswerText, courseStars, flipCard, gradeCourseQuiz,
  initialCards, initialQuiz, isCourseAnswerRight, isQuizDone, moveCard, newQuizSeed, nextQuestion, questionIndex,
  type CourseAnswer, type CourseLesson, type CourseProgress, type CourseQuestion, type Difficulty,
} from "@ielts/shared";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { loadCourseProgress, saveCourseCards, saveCourseQuiz } from "../../lib/course-client";
import { speak } from "../../lib/speak";
import { reportTotalXp } from "../../lib/use-activity";
import "./course.css";

type View = { name: "menu" } | { name: "cards" } | { name: "quiz"; difficulty: Difficulty; seed: number };
/** How the last result was saved; `xp` is what the server gave. */
type Save = { status: "saving" } | { status: "saved"; xp: number } | { status: "signed-out" } | { status: "failed" } | { status: "stale" };

const SaveLine = ({ save, onRetry }: { save: Save; onRetry: () => void }) => (
  <p role="status">
    {save.status === "saving" ? "Đang lưu…" : null}
    {save.status === "saved" ? (save.xp > 0 ? `+${save.xp} XP` : "Đã lưu. Phần này đã nhận XP trước đó.") : null}
    {save.status === "signed-out" ? "Đăng nhập để lưu tiến độ và nhận XP." : null}
    {save.status === "stale" ? <>Bài này vừa được cập nhật nên chưa lưu được. <button type="button" className="chip" onClick={() => window.location.reload()}>Tải lại trang</button></> : null}
    {save.status === "failed" ? <>Chưa lưu được. <button type="button" className="chip" onClick={onRetry}>Thử lại</button></> : null}
  </p>
);

const Speaker = ({ word }: { word: string }) => (
  <button type="button" className="chip" onClick={() => speak(word, true)} aria-label={`Nghe từ ${word}`}>🔊 Nghe</button>
);

const Cards = ({ lesson, reversed, onDone, onExit }: { lesson: CourseLesson; reversed: boolean; onDone: () => void; onExit: () => void }) => {
  const [session, setSession] = useState(initialCards);
  const card = lesson.cards[session.index];
  if (!card) return null;
  const total = lesson.cards.length;
  // Reversed: the meaning is the front and the English word the back.
  const showWord = session.flipped === reversed;
  return (
    <>
      <button type="button" className="chip" onClick={onExit}>✕ Thoát</button>
      <section className="card course-card" aria-live="polite">
        <p className="sub">{session.index + 1} / {total}</p>
        {showWord ? (
          <>
            <p className="course-word" lang="en">{card.word}</p>
            <p>/{card.ipa}/</p>
            <Speaker word={card.word} />
          </>
        ) : (
          <p className="course-word">{card.meaningVi}</p>
        )}
        {session.flipped ? (
          <>
            <p className="sub">{COURSE_POS_LABELS[card.pos]}</p>
            {card.noteVi ? <p>{card.noteVi}</p> : null}
            <ul className="course-examples">
              {card.examples.map((e) => <li key={e.en}><span lang="en">{e.en}</span><span className="sub">{e.vi}</span></li>)}
            </ul>
          </>
        ) : null}
      </section>
      <p className="sub">Đã mở {session.opened.length}/{total} thẻ</p>
      <button type="button" className="btn btn-block" onClick={() => setSession(flipCard)}>Lật thẻ</button>
      <div className="course-pair">
        <button type="button" className="btn btn-secondary" disabled={session.index === 0} onClick={() => setSession((s) => moveCard(s, -1, total))}>Trước</button>
        <button type="button" className="btn btn-secondary" disabled={session.index === total - 1} onClick={() => setSession((s) => moveCard(s, 1, total))}>Sau</button>
      </div>
      {allCardsOpened(session, total) ? <button type="button" className="btn btn-sun btn-block" onClick={onDone}>Hoàn tất bài</button> : null}
    </>
  );
};

const prompt = (q: CourseQuestion): string => {
  switch (q.kind) {
    case "true_false":
      return `“${q.word}” có nghĩa là “${q.shownMeaning}”. Đúng hay sai?`;
    case "choose_meaning":
      return `“${q.word}” nghĩa là gì?`;
    case "choose_word":
      return `Từ nào có nghĩa “${q.meaningVi}”?`;
    case "type_word":
      return `Viết từ tiếng Anh có nghĩa “${q.meaningVi}” (/${q.ipa}/)`;
  }
};

const choices = (q: CourseQuestion): { label: string; value: CourseAnswer }[] => {
  if (q.kind === "true_false") return [{ label: "Đúng", value: true }, { label: "Sai", value: false }];
  return q.kind === "type_word" ? [] : q.options.map((label, value) => ({ label, value }));
};

const Question = ({ question, checked, answer, onCheck }: {
  question: CourseQuestion; checked: boolean; answer: CourseAnswer; onCheck: (answer: CourseAnswer) => void;
}) => {
  const [text, setText] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim()) onCheck(text);
  };
  return (
    <>
      <h2>{prompt(question)}</h2>
      {question.kind === "type_word" ? (
        <form onSubmit={submit} className="course-type">
          <input value={text} onChange={(e) => setText(e.target.value)} readOnly={checked} maxLength={80} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label="Câu trả lời" />
          {checked ? null : <button type="submit" className="btn" disabled={!text.trim()}>Kiểm tra</button>}
        </form>
      ) : (
        <div className="course-options">
          {choices(question).map((c) => (
            <button key={String(c.value)} type="button" className={checked && answer === c.value ? "chip chip-chosen" : "chip"} disabled={checked} onClick={() => onCheck(c.value)}>
              {c.label}
            </button>
          ))}
        </div>
      )}
      {checked ? (
        <p role="status" className={isCourseAnswerRight(question, answer) ? "course-right" : "course-wrong"}>
          {isCourseAnswerRight(question, answer) ? "Đúng rồi!" : `Chưa đúng. Đáp án: ${correctCourseAnswerText(question)}`}
        </p>
      ) : null}
    </>
  );
};

const Quiz = ({ lesson, difficulty, seed, onAgain, onExit }: {
  lesson: CourseLesson; difficulty: Difficulty; seed: number; onAgain: () => void; onExit: () => void;
}) => {
  const questions = useMemo(() => buildCourseQuiz(lesson.cards, difficulty, seed), [lesson, difficulty, seed]);
  const [session, setSession] = useState(initialQuiz);
  const [save, setSave] = useState<Save>({ status: "saving" });
  const done = isQuizDone(session, questions.length);

  const send = useCallback(async () => {
    setSave({ status: "saving" });
    const result = await saveCourseQuiz(lesson.id, { version: lesson.version, difficulty, seed, answers: [...session.answers] });
    // The header chip shows the new total at once.
    if (result.status === "ok") reportTotalXp(result.data.totalXp);
    setSave(result.status === "ok" ? { status: "saved", xp: result.data.xpAwarded } : { status: result.status });
  }, [lesson, difficulty, seed, session.answers]);

  useEffect(() => {
    if (done) void send();
  }, [done, send]);

  if (done) {
    const grade = gradeCourseQuiz(questions, session.answers);
    return (
      <section className="card course-card">
        <h2>{grade.passed ? "Hoàn thành bài tập" : "Chưa đạt, thử lại nhé"}</h2>
        <p className="course-word">{grade.score}%</p>
        <p className="sub">{grade.right}/{grade.total} câu đúng · đạt từ {COURSE_PASS_PERCENT}%</p>
        {/* A failed run has nothing to report beyond a save that did not go through. */}
        {grade.passed || save.status !== "saved" ? <SaveLine save={save} onRetry={() => void send()} /> : null}
        <button type="button" className="btn btn-block" onClick={onExit}>Về bài học</button>
        <button type="button" className="btn btn-secondary btn-block" onClick={onAgain}>Làm lại</button>
      </section>
    );
  }

  const index = questionIndex(session);
  const question = questions[index];
  if (!question) return null;
  return (
    <>
      <button type="button" className="chip" onClick={onExit}>✕ Thoát</button>
      <p className="sub">{DIFFICULTY_LABEL[difficulty]} · {index + 1}/{questions.length}</p>
      <Question key={index} question={question} checked={session.checked} answer={session.answers[index] ?? null} onCheck={(a) => setSession((s) => checkAnswer(s, a))} />
      {session.checked ? <button type="button" className="btn btn-block" onClick={() => setSession(nextQuestion)}>Tiếp</button> : null}
    </>
  );
};

export const CourseLessonScreen = ({ lesson }: { lesson: CourseLesson }) => {
  const [view, setView] = useState<View>({ name: "menu" });
  const [progress, setProgress] = useState<CourseProgress>({ lessonId: lesson.id, cardsDone: false, passed: [] });
  const [signedOut, setSignedOut] = useState(false);
  const [reversed, setReversed] = useState(false);
  const [cardsSave, setCardsSave] = useState<Save | null>(null);

  const refresh = useCallback(async () => {
    const loaded = await loadCourseProgress();
    setSignedOut(loaded.status === "signed-out");
    const mine = loaded.status === "ok" ? loaded.data.find((p) => p.lessonId === lesson.id) : undefined;
    if (mine) setProgress(mine);
  }, [lesson.id]);

  useEffect(() => {
    if (view.name === "menu") void refresh();
  }, [view.name, refresh]);

  const finishCards = async () => {
    setView({ name: "menu" });
    setCardsSave({ status: "saving" });
    const result = await saveCourseCards(lesson.id, lesson.version);
    // Signed out nothing is stored, but the quiz still opens for this visit.
    if (result.status === "ok" || result.status === "signed-out") setProgress((p) => ({ ...p, cardsDone: true }));
    if (result.status === "ok") reportTotalXp(result.data.totalXp);
    setCardsSave(result.status === "ok" ? { status: "saved", xp: result.data.xpAwarded } : { status: result.status });
  };

  const exit = () => setView({ name: "menu" });

  return (
    <div className="course-page">
      {view.name === "cards" ? <Cards lesson={lesson} reversed={reversed} onDone={() => void finishCards()} onExit={exit} /> : null}
      {view.name === "quiz" ? (
        <Quiz key={view.seed} lesson={lesson} difficulty={view.difficulty} seed={view.seed} onAgain={() => setView({ ...view, seed: newQuizSeed() })} onExit={exit} />
      ) : null}
      {view.name === "menu" ? (
        <>
          <Link href={`/course/${lesson.deckId}`} className="stat-chip back">← {lesson.deckTitle}</Link>
          <h1>{lesson.title}</h1>
          <p className="sub">{lesson.cards.length} thẻ · ★ {courseStars(progress)}/{COURSE_MAX_STARS}</p>
          {signedOut ? <p role="note" className="muted">Đăng nhập để lưu tiến độ và nhận XP.</p> : null}
          {cardsSave ? <SaveLine save={cardsSave} onRetry={() => void finishCards()} /> : null}

          <section className="card">
            <h2>Học thẻ {progress.cardsDone ? "★" : ""}</h2>
            <div className="chips" role="group" aria-label="Hướng học">
              <button type="button" className={reversed ? "chip" : "chip chip-chosen"} aria-pressed={!reversed} onClick={() => setReversed(false)}>Từ → Nghĩa</button>
              <button type="button" className={reversed ? "chip chip-chosen" : "chip"} aria-pressed={reversed} onClick={() => setReversed(true)}>Nghĩa → Từ</button>
            </div>
            <button type="button" className="btn btn-block" onClick={() => { setCardsSave(null); setView({ name: "cards" }); }}>Học thẻ</button>
          </section>

          <section className="card">
            <h2>Bài tập</h2>
            {progress.cardsDone ? null : <p className="sub">Xem hết thẻ để mở Bài tập.</p>}
            <div className="chips">
              {DIFFICULTIES.map((d) => (
                <button key={d} type="button" className="chip" disabled={!progress.cardsDone} onClick={() => setView({ name: "quiz", difficulty: d, seed: newQuizSeed() })}>
                  {DIFFICULTY_LABEL[d]} {progress.passed.includes(d) ? "★" : ""}
                </button>
              ))}
            </div>
          </section>

          <div className="course-pair">
            <div className="card course-locked" aria-disabled="true"><strong>Nghe viết</strong><span className="sub">Sắp có</span></div>
            <div className="card course-locked" aria-disabled="true"><strong>Luyện nói</strong><span className="sub">Sắp có</span></div>
          </div>
        </>
      ) : null}
    </div>
  );
};
