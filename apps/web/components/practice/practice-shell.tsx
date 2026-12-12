"use client";

import { scoreOf, type ItemResponse, type Lesson } from "@ielts/shared";
import Link from "next/link";
import { useState } from "react";
import { InlineText } from "../inline-text";
import { ItemInput } from "./item-input";
import {
  advance, check, correctAnswerText, explanationText, initialState, isSupported, levelTally, nextLevel,
  resultFor, responseText, skip, type PracticeState,
} from "./practice-state";

export const PracticeShell = ({ lesson }: { lesson: Lesson }) => {
  const exercises = lesson.exercises;
  const [state, setState] = useState<PracticeState>(initialState);
  const [draft, setDraft] = useState<ItemResponse | null>(null);
  const [round, setRound] = useState(0);

  const exercise = exercises[state.levelIndex];
  const backLink = <Link href={`/lessons/${lesson.slug}`} className="back">← Về bài học</Link>;

  if (state.phase === "finished") {
    const score = scoreOf(state.results);
    return (
      <div>
        {backLink}
        <h1>Hoàn thành bài tập</h1>
        <p className="score" role="status">{score === null ? "Bạn đã làm xong." : `Điểm: ${score}%`}</p>
        <div className="actions">
          <Link href="/roadmap" className="btn">Về lộ trình</Link>
          <button type="button" className="btn btn-secondary" onClick={() => { setState(initialState()); setDraft(null); setRound((r) => r + 1); }}>
            Làm lại cả bài
          </button>
        </div>
      </div>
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
        <button type="button" className="btn" onClick={() => { setState(nextLevel(state, exercises)); setDraft(null); }}>
          {last ? "Xem kết quả" : "Sang cấp tiếp"}
        </button>
      </div>
    );
  }

  const supported = isSupported(exercise);
  const checked = state.phase === "checked";
  const result = resultFor(state, state.levelIndex, state.itemIndex);
  const count = exercise.items.length;
  const isLastItem = state.itemIndex + 1 >= count;

  const goNext = () => { setState(advance(state, exercises)); setDraft(null); };

  return (
    <div>
      {backLink}
      <p className="muted">Cấp {state.levelIndex + 1}/{exercises.length} · Câu {state.itemIndex + 1}/{count}</p>
      {state.itemIndex === 0 && !checked && (
        <section className="level-intro">
          <h1>{exercise.title}</h1>
          <p><InlineText text={exercise.instruction} /></p>
        </section>
      )}

      {supported ? (
        <div key={`${round}:${state.levelIndex}:${state.itemIndex}`}>
          <ItemInput exercise={exercise} itemIndex={state.itemIndex} locked={checked} onChange={setDraft} />
        </div>
      ) : (
        <p className="empty">Dạng bài này chưa được hỗ trợ. Bạn có thể bỏ qua câu này.</p>
      )}

      {checked && result && (
        <div className={`feedback ${result.correct ? "feedback-right" : "feedback-wrong"}`} role="status">
          <strong>{result.correct ? "✓ Đúng rồi!" : "✗ Chưa đúng"}</strong>
          {!result.correct && (
            <>
              <p>Bạn chọn: {responseText(exercise, state.itemIndex, result.response) || "(trống)"}</p>
              <p>Đáp án đúng: <strong>{correctAnswerText(exercise, state.itemIndex)}</strong></p>
            </>
          )}
          {explanationText(exercise, state.itemIndex) && (
            <p><InlineText text={explanationText(exercise, state.itemIndex)} /></p>
          )}
        </div>
      )}

      <div className="actions">
        {!supported ? (
          <button type="button" className="btn" onClick={() => { setState(skip(state, exercises)); setDraft(null); }}>Bỏ qua</button>
        ) : checked ? (
          <button type="button" className="btn" onClick={goNext}>{isLastItem ? "Xong cấp này" : "Câu tiếp"}</button>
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
