"use client";

import type { ItemResponse, Lesson, PracticeResult } from "@ielts/shared";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { InlineText } from "../inline-text";
import { ItemInput } from "./item-input";
import { ResultView } from "./result-view";
import {
  advance, check, correctAnswerText, explanationText, initialState, isSupported, levelTally, nextLevel,
  resultFor, responseText, selfMark, skip, startRetry, type PracticeState,
} from "./practice-state";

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
  const feedbackRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);

  // Keyboard and screen reader users: follow the screen. After "Kiểm tra" go to the feedback,
  // after "Câu tiếp" go to the new question.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (state.phase === "checked") feedbackRef.current?.focus();
    else if (state.phase === "answering") questionRef.current?.focus();
  }, [state.phase, state.levelIndex, state.itemIndex, round]);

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
  const backLink = <Link href={`/lessons/${lesson.slug}`} className="back">← Về bài học</Link>;

  if (exercises.every((e) => e.items.length === 0)) {
    return (
      <div>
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

  if (state.phase === "level-done") {
    const { right, total } = levelTally(state, state.levelIndex);
    const last = state.levelIndex + 1 >= exercises.length;
    return (
      <div>
        {backLink}
        <h1>{exercise.title}</h1>
        <p className="score" role="status">{total === 0 ? "Đã xong cấp này." : `Bạn đúng ${right}/${total} câu`}</p>
        <button type="button" className="btn" onClick={() => move(nextLevel(state, exercises))}>
          {last ? "Xem kết quả" : "Sang cấp tiếp"}
        </button>
      </div>
    );
  }

  const supported = isSupported(exercise);
  const checked = state.phase === "checked";
  const result = resultFor(state, state.levelIndex, state.itemIndex);
  const retrying = state.mode === "retry";
  const count = exercise.items.length;
  const isLastItem = retrying ? state.cursor + 1 >= state.queue.length : state.itemIndex + 1 >= count;
  const openItem = exercise.type === "open" ? exercise.items[state.itemIndex] : undefined;
  const needsSelfMark = checked && exercise.type === "translate" && result?.correct === false && selfVerdict === null;
  const explanation = explanationText(exercise, state.itemIndex);

  return (
    <div>
      {backLink}
      <p className="muted">
        {retrying
          ? `Làm lại câu sai · Câu ${state.cursor + 1}/${state.queue.length}`
          : `Cấp ${state.levelIndex + 1}/${exercises.length} · Câu ${state.itemIndex + 1}/${count}`}
      </p>
      <section className="level-intro">
        <h1>{exercise.title}</h1>
        <p><InlineText text={exercise.instruction} /></p>
      </section>

      <div ref={questionRef} tabIndex={-1} className="focus-target">
        {supported ? (
          <div key={`${round}:${state.levelIndex}:${state.itemIndex}`}>
            <ItemInput exercise={exercise} itemIndex={state.itemIndex} locked={checked} onChange={setDraft} />
          </div>
        ) : (
          <p className="empty">Dạng bài này chưa được hỗ trợ. Bạn có thể bỏ qua câu này.</p>
        )}
      </div>

      {checked && result && (
        <div
          ref={feedbackRef}
          tabIndex={-1}
          className={`feedback focus-target ${result.correct === null ? "feedback-neutral" : result.correct ? "feedback-right" : "feedback-wrong"}`}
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
              <strong>
                {result.correct
                  ? (result.selfMarked ? "✓ Bạn tự đánh giá: đúng ý" : "✓ Đúng rồi!")
                  : "✗ Chưa đúng"}
              </strong>
              {!result.correct && (
                <>
                  <p>Bạn trả lời: {responseText(exercise, state.itemIndex, result.response) || "(trống)"}</p>
                  <p>
                    {exercise.type === "translate" ? "Câu mẫu: " : "Đáp án đúng: "}
                    <strong>{correctAnswerText(exercise, state.itemIndex)}</strong>
                  </p>
                </>
              )}
              {explanation && <p><InlineText text={explanation} /></p>}
              {exercise.type === "translate" && result.correct === false && selfVerdict !== "right" && (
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

      <div className="actions">
        {!supported ? (
          <button type="button" className="btn" onClick={() => move(skip(state, exercises))}>Bỏ qua</button>
        ) : checked ? (
          <button type="button" className="btn" disabled={needsSelfMark} onClick={() => move(advance(state, exercises))}>
            {exercise.type === "open" ? "Mình đã đối chiếu" : isLastItem ? (retrying ? "Xem kết quả" : "Xong cấp này") : "Câu tiếp"}
          </button>
        ) : (
          <button
            type="button"
            className="btn"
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
