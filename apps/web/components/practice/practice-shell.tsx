"use client";

import {
  advance, check, correctAnswerText, explanationText, initialState, isSupported, levelTally, nextLevel,
  resultFor, responseText, selfMark, skip, startRetry, timeLimitSeconds, timeUp, type PracticeState,
  type ItemResponse, type Lesson, type PracticeResult,
} from "@ielts/shared";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { InlineText } from "../inline-text";
import { ItemInput } from "./item-input";
import { ResultView } from "./result-view";
import { announcementFor, remainingFraction, urgencyOf, useCountdown } from "./use-countdown";

interface Props {
  lesson: Lesson;
  /** Slug of the next lesson in the roadmap; null sends the learner back to the roadmap. */
  nextSlug?: string | null;
  /** Called once when the learner begins the first level (AC13). */
  onStart?: () => void;
  /** Called once each time a run ends. `results` are that run's own results. */
  onFinish?: (run: FinishedRun) => void;
}

export interface FinishedRun {
  /** "full": the whole lesson (or its restart). "retry": only the wrong items again (AC6). */
  mode: "full" | "retry";
  results: readonly PracticeResult[];
  /** Results of the first full run, kept for the lesson score; null for a full run. */
  firstRun: readonly PracticeResult[] | null;
}

export const PracticeShell = ({ lesson, nextSlug = null, onStart, onFinish }: Props) => {
  const exercises = lesson.exercises;
  const [state, setState] = useState<PracticeState>(() => initialState(exercises));
  /** The first full run, kept while the learner retries wrong items (its score is not replaced). */
  const [firstRun, setFirstRun] = useState<PracticeState | null>(null);
  const [draft, setDraft] = useState<ItemResponse | null>(null);
  const [selfVerdict, setSelfVerdict] = useState<"right" | "wrong" | null>(null);
  const [round, setRound] = useState(0);
  /** Key of the level intro the learner already dismissed (intro is local UI state, not part of the flow). */
  const [introDone, setIntroDone] = useState<string | null>(null);
  const draftRef = useRef<ItemResponse | null>(null);
  draftRef.current = draft;
  const stateRef = useRef(state);
  stateRef.current = state;
  const feedbackRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);

  const introKey = state.mode === "retry" ? `${round}:retry` : `${round}:${state.levelIndex}`;
  const atFirstItem = state.mode === "retry" ? state.cursor === 0 : state.itemIndex === 0;
  const showIntro = state.phase === "answering" && atFirstItem && introDone !== introKey;

  // Keyboard and screen reader users: follow the screen. After "Kiểm tra" go to the feedback,
  // after "Câu tiếp" go to the new question.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (state.phase === "checked") feedbackRef.current?.focus();
    else if (state.phase === "answering") (showIntro ? introRef : questionRef).current?.focus();
  }, [state.phase, state.levelIndex, state.itemIndex, round, showIntro]);

  // Callbacks live in a ref so a new function identity never re-fires them.
  const callbacks = useRef({ onStart, onFinish });
  callbacks.current = { onStart, onFinish };
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    callbacks.current.onStart?.();
  }, []);
  const reportedRound = useRef(-1);
  useEffect(() => {
    if (state.phase !== "finished" || state.results.length === 0 || reportedRound.current === round) return;
    reportedRound.current = round;
    const retrying = state.mode === "retry";
    callbacks.current.onFinish?.({
      mode: state.mode,
      results: state.results,
      firstRun: retrying ? (firstRun?.results ?? null) : null,
    });
  }, [state, round, firstRun]);

  const limit = (() => {
    const current = exercises[state.levelIndex];
    return current && isSupported(current) ? timeLimitSeconds(current.type) : null;
  })();
  const remaining = useCountdown({
    limit,
    active: state.phase === "answering" && !showIntro,
    resetKey: `${round}:${state.levelIndex}:${state.itemIndex}:${state.cursor}`,
    onExpire: () => {
      const current = stateRef.current;
      setState(timeUp(current, exercises, draftRef.current));
    },
  });

  const move = (next: PracticeState) => { setState(next); setDraft(null); setSelfVerdict(null); };
  const restart = () => { setFirstRun(null); move(initialState(exercises)); setRound((r) => r + 1); };
  const retryWrong = () => {
    const next = startRetry(state);
    if (next === state) return;
    setFirstRun((prev) => prev ?? state);
    move(next);
    setRound((r) => r + 1);
  };

  const exercise = exercises[state.levelIndex];
  const closeLink = (
    <Link href={`/lessons/${lesson.slug}`} className="close-link" aria-label="Thoát về bài học">
      <span aria-hidden="true">✕</span>
    </Link>
  );
  const backLink = <Link href={`/lessons/${lesson.slug}`} className="back">← Về bài học</Link>;

  if (exercises.every((e) => e.items.length === 0)) {
    return (
      <div className="practice-card">
        {backLink}
        <p className="empty">Bài này chưa có câu hỏi nào.</p>
        <Link href="/roadmap" className="btn">Về lộ trình</Link>
      </div>
    );
  }

  if (state.phase === "finished") {
    return (
      <ResultView
        lessonSlug={lesson.slug}
        exercises={exercises}
        state={state}
        firstRun={firstRun}
        nextSlug={nextSlug}
        onRetryWrong={retryWrong}
        onRestart={restart}
      />
    );
  }

  if (!exercise) return <p className="empty">Bài này chưa có bài tập.</p>;

  const retrying = state.mode === "retry";
  const count = exercise.items.length;
  const position = retrying
    ? `Làm lại câu sai · Câu ${state.cursor + 1}/${state.queue.length}`
    : `Cấp ${state.levelIndex + 1}/${exercises.length} · Câu ${state.itemIndex + 1}/${count}`;
  const levelLabel = retrying ? "Làm lại câu sai" : `Cấp ${state.levelIndex + 1}/${exercises.length}`;

  if (state.phase === "level-done") {
    const { right, total } = levelTally(state, state.levelIndex);
    const last = state.levelIndex + 1 >= exercises.length;
    return (
      <div className="practice-card practice-screen" key={`done:${state.levelIndex}`}>
        <div className="topbar">{closeLink}<span className="topbar-label">{levelLabel}</span></div>
        <h1>{exercise.title}</h1>
        <p className="score" role="status">{total === 0 ? "Đã xong cấp này." : `Bạn đúng ${right}/${total} câu`}</p>
        <button type="button" className="btn btn-block" onClick={() => move(nextLevel(state, exercises))}>
          {last ? "Xem kết quả" : "Sang cấp tiếp"}
        </button>
      </div>
    );
  }

  if (showIntro) {
    const total = retrying ? state.queue.length : count;
    const seconds = timeLimitSeconds(exercise.type);
    return (
      <div className="practice-card practice-screen" key={`intro:${introKey}`}>
        <div className="topbar">{closeLink}<span className="topbar-label">{levelLabel}</span></div>
        <div ref={introRef} tabIndex={-1} className="level-intro focus-target">
          <p className="intro-kicker">{retrying ? "Ôn lại những câu chưa đúng" : levelLabel}</p>
          <h1>{retrying ? "Làm lại câu sai" : exercise.title}</h1>
          <p className="intro-text"><InlineText text={exercise.instruction} /></p>
          <p className="muted">
            {total} câu{seconds === null ? " · không giới hạn thời gian" : ` · tối đa ${seconds} giây mỗi câu`}
          </p>
        </div>
        <button type="button" className="btn btn-block" onClick={() => setIntroDone(introKey)}>Bắt đầu</button>
      </div>
    );
  }

  const supported = isSupported(exercise);
  const checked = state.phase === "checked";
  const result = resultFor(state, state.levelIndex, state.itemIndex);
  const timedOut = result?.timedOut === true;
  const openItem = exercise.type === "open" ? exercise.items[state.itemIndex] : undefined;
  const isLastItem = retrying ? state.cursor + 1 >= state.queue.length : state.itemIndex + 1 >= count;
  const needsSelfMark = checked && exercise.type === "translate" && result?.correct === false && !timedOut && selfVerdict === null;
  const explanation = explanationText(exercise, state.itemIndex);
  const done = retrying ? state.cursor : state.itemIndex;
  const segments = retrying ? state.queue.length : count;
  const progress = (done + (checked ? 1 : 0)) / Math.max(segments, 1);
  const urgency = remaining === null ? "ok" : urgencyOf(remaining);
  const shownDraft = result && timedOut ? responseText(exercise, state.itemIndex, result.response) : "";

  return (
    <div className="practice-card practice-screen">
      <div className="topbar">
        {closeLink}
        <span className="topbar-label">{position}</span>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label="Tiến độ cấp này"
        aria-valuemin={0}
        aria-valuemax={segments}
        aria-valuenow={done + (checked ? 1 : 0)}
      >
        <div className="progress-fill" style={{ transform: `scaleX(${progress})` }} />
        <div className="progress-ticks" aria-hidden="true">
          {Array.from({ length: segments > 1 && segments <= 20 ? segments - 1 : 0 }, (_, i) => <span key={i} />)}
        </div>
      </div>

      {remaining !== null && limit !== null && !checked && (
        <div className={`timer timer-${urgency}`} role="timer" aria-label={`Thời gian còn lại: ${remaining} giây`}>
          <span className="timer-icon" aria-hidden="true">{urgency === "low" ? "⚠" : "⏱"}</span>
          <span className="timer-num" aria-hidden="true">{remaining}s</span>
          {urgency === "low" && <span className="timer-label" aria-hidden="true">Sắp hết giờ</span>}
          <span className="timer-bar" aria-hidden="true">
            <span className="timer-fill" style={{ transform: `scaleX(${remainingFraction(remaining, limit)})` }} />
          </span>
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">{checked || remaining === null ? "" : announcementFor(remaining)}</p>

      <div ref={questionRef} tabIndex={-1} className="focus-target question-card" key={`${round}:${state.levelIndex}:${state.itemIndex}:${state.cursor}`}>
        <p className="caption"><InlineText text={exercise.instruction} /></p>
        {supported ? (
          <ItemInput exercise={exercise} itemIndex={state.itemIndex} locked={checked} onChange={setDraft} />
        ) : (
          <p className="empty">Dạng bài này chưa được hỗ trợ. Bạn có thể bỏ qua câu này.</p>
        )}
      </div>

      {checked && result && (
        <div
          ref={feedbackRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className={`feedback focus-target ${
            result.correct === null ? "feedback-neutral" : result.correct ? "feedback-right" : timedOut ? "feedback-timeout feedback-wrong" : "feedback-wrong feedback-shake"
          }`}
        >
          {openItem ? (
            <>
              <strong>Đã nộp. Câu này không chấm điểm.</strong>
              <p>Tiêu chí: <InlineText text={openItem.rubric} /></p>
              {openItem.sample && <p>Bài mẫu: <strong>{openItem.sample}</strong></p>}
              <p className="muted">Hãy so câu của bạn với bài mẫu rồi bấm "Mình đã đối chiếu".</p>
            </>
          ) : (
            <>
              <strong className="feedback-title">
                <span className="pop" aria-hidden="true">{result.correct ? "✓" : timedOut ? "⏰" : "✗"}</span>
                {result.correct
                  ? (result.selfMarked ? "Bạn tự đánh giá: đúng ý" : "Đúng rồi!")
                  : timedOut ? "Hết giờ" : "Chưa đúng"}
              </strong>
              {!result.correct && (
                <>
                  <p>Bạn trả lời: {timedOut && shownDraft === "" ? "(hết giờ)" : (responseText(exercise, state.itemIndex, result.response) || "(trống)")}</p>
                  <p>
                    {exercise.type === "translate" ? "Câu mẫu: " : "Đáp án đúng: "}
                    <strong>{correctAnswerText(exercise, state.itemIndex)}</strong>
                  </p>
                </>
              )}
              {explanation && <p><InlineText text={explanation} /></p>}
              {exercise.type === "translate" && result.correct === false && !timedOut && selfVerdict !== "right" && (
                <div>
                  <p>Câu của bạn có đúng ý với câu mẫu không?</p>
                  <div className="actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => { setState(selfMark(state, exercises, true)); setSelfVerdict("right"); }}
                    >
                      Đúng ý
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setSelfVerdict("wrong")}>
                      Chưa đúng ý
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <div className="actions actions-sticky">
        {!supported ? (
          <button type="button" className="btn btn-block" onClick={() => move(skip(state, exercises))}>Bỏ qua</button>
        ) : checked ? (
          <button type="button" className="btn btn-block" disabled={needsSelfMark} onClick={() => move(advance(state, exercises))}>
            {exercise.type === "open" ? "Mình đã đối chiếu" : isLastItem ? (retrying ? "Xem kết quả" : "Xong cấp này") : "Câu tiếp"}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-block"
            disabled={draft === null}
            onClick={() => { if (draft) setState(check(state, exercises, draft)); }}
          >
            Kiểm tra
          </button>
        )}
      </div>
    </div>
  );
};
