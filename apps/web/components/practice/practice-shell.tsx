"use client";

import {
  advance, answerSound, DIFFICULTIES, exercisesForDifficulty, check, correctAnswerText, correctRunLength, explanationText, finishSound, initialState, isPassed, isSupported, levelTally, nextLevel,
  resultFor, responseText, selfMark, skip, startRetry, timeLimitSeconds, timeUp, type PracticeState,
  type Difficulty, type Exercise, type ItemResponse, type Lesson, type PracticeResult,
} from "@ielts/shared";
import Link from "next/link";
import "./practice.css";
import { useEffect, useRef, useState } from "react";
import { InlineText } from "../inline-text";
import { bubblePrompt, ItemInput } from "./item-input";
import { Mascot, type MascotMood } from "./mascot";
import { pickerHref } from "../../lib/practice-level";
import { playSound, preloadSounds } from "../../lib/sound";
import { SOUND_EVENTS } from "@ielts/shared";
import { ResultView, type XpLine } from "./result-view";
import { announcementFor, remainingFraction, urgencyOf, useCountdown } from "./use-countdown";

interface Props {
  lesson: Lesson;
  /** Exercises to run: one difficulty (`exercisesForDifficulty`). Default: every exercise of the lesson (admin preview). */
  exercises?: readonly Exercise[];
  /** Set when running one difficulty: shown on the result and used for the exit link back to the level picker (AC7). */
  difficulty?: Difficulty;
  /** XP line of the result screen; the parent knows what the server or this device granted. */
  xpLine?: XpLine;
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

export const PracticeShell = ({ lesson, exercises: given, difficulty, xpLine, nextSlug = null, onStart, onFinish }: Props) => {
  const exercises = given ?? lesson.exercises;
  const availableLevels = DIFFICULTIES.filter((d) => exercisesForDifficulty(lesson, d).exercises.some((e) => e.items.length > 0));
  const exitHref = difficulty ? pickerHref(lesson.slug) : `/lessons/${lesson.slug}`;
  const exitLabel = difficulty ? "Thoát, chọn cấp khác" : "Thoát về bài học";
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
  useEffect(() => preloadSounds(SOUND_EVENTS), []);

  // Sound for a just-checked answer (FEAT-015): right, wrong, time out, or a combo at 5 and 10 in a row.
  const soundedFor = useRef<string | null>(null);
  useEffect(() => {
    if (state.phase !== "checked") return;
    const key = `${round}:${state.levelIndex}:${state.itemIndex}:${state.cursor}`;
    if (soundedFor.current === key) return;
    soundedFor.current = key;
    const last = state.results[state.results.length - 1];
    if (!last) return;
    const sound = answerSound({ correct: last.correct, timedOut: last.timedOut === true, correctInARow: correctRunLength(state.results) });
    if (sound) playSound(sound);
  }, [state, round]);

  const reportedRound = useRef(-1);
  useEffect(() => {
    if (state.phase !== "finished" || state.results.length === 0 || reportedRound.current === round) return;
    reportedRound.current = round;
    playSound(finishSound({ passed: isPassed(state.results), mode: state.mode, firstTry: round === 0 }));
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
      setState((prev) => timeUp(prev, exercises, draftRef.current));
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
    <Link href={exitHref} className="pr-close" aria-label={exitLabel}>
      <span aria-hidden="true">✕</span>
    </Link>
  );
  const backLink = <Link href={exitHref} className="back">{difficulty ? "← Chọn cấp khác" : "← Về bài học"}</Link>;

  if (exercises.every((e) => e.items.length === 0)) {
    return (
      <div className="practice-root">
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
        difficulty={difficulty}
        xpLine={xpLine}
        exercises={exercises}
        state={state}
        firstRun={firstRun}
        nextSlug={nextSlug}
        availableLevels={availableLevels}
        onRetryWrong={retryWrong}
        onRestart={restart}
      />
    );
  }

  if (!exercise) {
    return (
      <div className="practice-root">
        {backLink}
        <p className="empty">Bài này chưa có bài tập.</p>
      </div>
    );
  }

  const retrying = state.mode === "retry";
  const count = exercise.items.length;
  const position = retrying
    ? `Làm lại câu sai · Câu ${state.cursor + 1}/${state.queue.length}`
    : `Phần ${state.levelIndex + 1}/${exercises.length} · Câu ${state.itemIndex + 1}/${count}`;
  const levelLabel = retrying ? "Làm lại câu sai" : `Phần ${state.levelIndex + 1}/${exercises.length}`;

  if (state.phase === "level-done") {
    const { right, total } = levelTally(state, state.levelIndex);
    const last = state.levelIndex + 1 >= exercises.length;
    return (
      <div className="practice-root" key={`done:${state.levelIndex}`}>
        <div className="pr-top">{closeLink}<span className="pr-position">{levelLabel}</span></div>
        <div className="pr-center">
          <Mascot mood="cheer" size={120} />
          <h1 className="pr-title">{exercise.title}</h1>
          <p className="pr-big" role="status">{total === 0 ? "Đã xong phần này." : `Bạn đúng ${right}/${total} câu`}</p>
        </div>
        <div className="pr-foot">
          <button type="button" className="btn btn-block" onClick={() => { playSound("tap"); move(nextLevel(state, exercises)); }}>
            {last ? "Xem kết quả" : "Sang phần tiếp"}
          </button>
        </div>
      </div>
    );
  }

  if (showIntro) {
    const total = retrying ? state.queue.length : count;
    const seconds = timeLimitSeconds(exercise.type);
    return (
      <div className="practice-root" key={`intro:${introKey}`}>
        <div className="pr-top">{closeLink}</div>
        <div ref={introRef} tabIndex={-1} className="pr-center focus-target">
          <Mascot mood="cheer" size={120} />
          <p className="pr-kicker">{retrying ? "Ôn lại những câu chưa đúng" : levelLabel}</p>
          <h1 className="pr-title">{retrying ? "Làm lại câu sai" : exercise.title}</h1>
          <p className="pr-sub"><InlineText text={exercise.instruction} /></p>
          <div className="pr-chips">
            <span className="pr-chip">{total} câu</span>
            <span className="pr-chip">{seconds === null ? "không giới hạn thời gian" : `tối đa ${seconds} giây mỗi câu`}</span>
            <span className="pr-chip">Đạt khi đúng hết</span>
          </div>
        </div>
        <div className="pr-foot">
          <button type="button" className="btn btn-block" onClick={() => { playSound("tap"); setIntroDone(introKey); }}>Bắt đầu</button>
        </div>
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
  const lastWrong = state.results[state.results.length - 1]?.correct === false;
  const urgency = remaining === null ? "ok" : urgencyOf(remaining);
  const shownDraft = result && timedOut ? responseText(exercise, state.itemIndex, result.response) : "";
  const prompt = bubblePrompt(exercise, state.itemIndex);

  let mood: MascotMood = urgency === "low" ? "time" : urgency === "warn" ? "worry" : "happy";
  if (checked && result) mood = timedOut ? "time" : result.correct === false ? "sad" : result.correct ? "cheer" : "happy";

  const sheetKind = !result || result.correct === null ? "neutral" : result.correct ? "right" : timedOut ? "out" : "wrong";

  return (
    <div className="practice-root">
      <div className="pr-top">
        {closeLink}
        <div
          className="pr-bar"
          role="progressbar"
          aria-label="Tiến độ phần này"
          aria-valuemin={0}
          aria-valuemax={segments}
          aria-valuenow={done + (checked ? 1 : 0)}
          aria-valuetext={`Câu ${Math.min(done + (checked ? 1 : 0), segments)} / ${segments}`}
        >
          <span className={`pr-bar-fill${lastWrong ? " pr-bar-bad" : ""}`} style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      </div>
      <p className="pr-position">{position}</p>

      {remaining !== null && limit !== null && !checked && (
        <>
          <div className={`pr-timer pr-timer-${urgency}`} role="timer" aria-label={`Thời gian còn lại: ${remaining} giây`}>
            <span className="pr-timer-track" aria-hidden="true">
              <span className="pr-timer-fill" style={{ width: `${Math.round(remainingFraction(remaining, limit) * 100)}%` }} />
            </span>
            <span className="pr-timer-num" aria-hidden="true">
              <svg className="pr-timer-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="13" r="8.5" fill="currentColor" />
                <path d="M12 8v5l3 2" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <path d="M9 2.5h6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
              {remaining}s
            </span>
          </div>
          <p className="pr-timer-label" aria-hidden="true">{urgency === "low" ? "⚠ Sắp hết giờ!" : ""}</p>
        </>
      )}
      <p className="sr-only" role="status" aria-live="polite">{checked || remaining === null ? "" : announcementFor(remaining)}</p>

      <div ref={questionRef} tabIndex={-1} className="pr-body focus-target" key={`${round}:${state.levelIndex}:${state.itemIndex}:${state.cursor}`}>
        <div className="pr-ask">
          <Mascot mood={mood} size={78} />
          <div className="pr-bubble">
            <p className="pr-caption"><InlineText text={exercise.instruction} /></p>
            {prompt !== "" && <p className="pr-q"><InlineText text={prompt} /></p>}
          </div>
        </div>
        {supported ? (
          <ItemInput exercise={exercise} itemIndex={state.itemIndex} locked={checked} onChange={setDraft} onSubmit={() => { if (draft && !checked) setState(check(state, exercises, draft)); }} />
        ) : (
          <p className="empty">Dạng bài này chưa được hỗ trợ. Bạn có thể bỏ qua câu này.</p>
        )}
      </div>

      {checked && result ? (
        <div className={`pr-sheet pr-sheet-${sheetKind}`}>
          <div ref={feedbackRef} tabIndex={-1} role="status" aria-live="polite" className="pr-sheet-body">
            {openItem ? (
              <>
                <strong className="pr-sheet-title">Đã nộp. Câu này không chấm điểm.</strong>
                <p>Tiêu chí: <InlineText text={openItem.rubric} /></p>
                {openItem.sample && <p>Bài mẫu: <strong>{openItem.sample}</strong></p>}
                <p>Hãy so câu của bạn với bài mẫu rồi bấm "Mình đã đối chiếu".</p>
              </>
            ) : (
              <>
                <strong className="pr-sheet-title">
                  <span aria-hidden="true">{result.correct ? "✓" : timedOut ? "⏰" : "✗"}</span>
                  {result.correct
                    ? (result.selfMarked ? "Bạn tự đánh giá: đúng ý" : "Đúng rồi, giỏi quá!")
                    : timedOut ? "Hết giờ rồi!" : "Chưa đúng"}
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
          <button
            type="button"
            className={`btn btn-block${sheetKind === "wrong" ? " pr-btn-red" : sheetKind === "out" ? " pr-btn-sun" : ""}`}
            disabled={needsSelfMark}
            onClick={() => { playSound("tap"); move(advance(state, exercises)); }}
          >
            {exercise.type === "open" ? "Mình đã đối chiếu" : isLastItem ? (retrying ? "Xem kết quả" : "Xong phần này") : "Câu tiếp"}
          </button>
        </div>
      ) : (
        <div className="pr-foot">
          {!supported ? (
            <button type="button" className="btn btn-block" onClick={() => move(skip(state, exercises))}>Bỏ qua</button>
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
      )}
    </div>
  );
};
