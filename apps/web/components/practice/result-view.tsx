import type { Exercise } from "@ielts/shared";
import { scoreOf } from "@ielts/shared";
import Link from "next/link";
import { InlineText } from "../inline-text";
import {
  correctAnswerText, explanationText, promptText, responseText, wrongResults, type PracticeState,
} from "./practice-state";

interface Props {
  lessonSlug: string;
  exercises: readonly Exercise[];
  state: PracticeState;
  /** Results of the first full run, when `state` is a retry of it. */
  firstRun: PracticeState | null;
  nextSlug: string | null;
  onRetryWrong: () => void;
  onRestart: () => void;
}

const scoreLine = (score: number | null): string => (score === null ? "Bạn đã làm xong." : `Điểm: ${score}%`);

export const ResultView = ({ lessonSlug, exercises, state, firstRun, nextSlug, onRetryWrong, onRestart }: Props) => {
  const wrong = wrongResults(state);
  const retrying = state.mode === "retry";
  return (
    <div>
      <Link href={`/lessons/${lessonSlug}`} className="back">← Về bài học</Link>
      <h1>{retrying ? "Kết quả làm lại câu sai" : "Hoàn thành bài tập"}</h1>
      <p className="score" role="status">{scoreLine(scoreOf(state.results))}</p>
      {retrying && firstRun && (
        <p className="muted">Điểm lần đầu vẫn giữ nguyên: {firstRun.results.length === 0 ? "—" : scoreLine(scoreOf(firstRun.results))}</p>
      )}

      {wrong.length === 0 ? (
        <p className="feedback feedback-right">✓ Bạn không sai câu nào.</p>
      ) : (
        <section aria-labelledby="wrong-heading">
          <h2 id="wrong-heading">Câu sai ({wrong.length})</h2>
          <ol className="wrong-list">
            {wrong.map((r) => {
              const exercise = exercises[r.levelIndex];
              if (!exercise) return null;
              const explanation = explanationText(exercise, r.itemIndex);
              return (
                <li key={`${r.levelIndex}:${r.itemIndex}`} className="feedback feedback-wrong">
                  <p><strong><InlineText text={promptText(exercise, r.itemIndex)} /></strong></p>
                  <p>Bạn trả lời: {responseText(exercise, r.itemIndex, r.response) || "(trống)"}</p>
                  <p>Đáp án đúng: <strong>{correctAnswerText(exercise, r.itemIndex)}</strong></p>
                  {explanation && <p><InlineText text={explanation} /></p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <div className="actions">
        {wrong.length > 0 && (
          <button type="button" className="btn" onClick={onRetryWrong}>Làm lại câu sai</button>
        )}
        <button type="button" className="btn btn-secondary" onClick={onRestart}>Làm lại cả bài</button>
        {nextSlug ? (
          <Link href={`/lessons/${nextSlug}`} className="btn btn-secondary">Bài tiếp theo</Link>
        ) : (
          <Link href="/roadmap" className="btn btn-secondary">Về lộ trình</Link>
        )}
      </div>
    </div>
  );
};
