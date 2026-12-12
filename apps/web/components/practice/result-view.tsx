import { PASS_SCORE, isPassed, scoreOf, type Exercise } from "@ielts/shared";
import Link from "next/link";
import { InlineText } from "../inline-text";
import { Confetti } from "./confetti";
import { Mascot } from "./mascot";
import { correctAnswerText, explanationText, promptText, responseText, wrongResults, type PracticeState } from "@ielts/shared";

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
  const score = scoreOf(state.results);
  const passed = isPassed(state.results);
  const timedOutCount = state.results.filter((r) => r.timedOut === true).length;
  const failedFull = !retrying && !passed;
  const nextAction = nextSlug ? (
    <Link href={`/lessons/${nextSlug}`} className="btn btn-secondary btn-block">Bài tiếp theo</Link>
  ) : (
    <Link href="/roadmap" className="btn btn-secondary btn-block">Về lộ trình</Link>
  );
  const right = state.results.filter((r) => r.correct === true).length;
  const graded = state.results.filter((r) => r.correct !== null).length;
  const showPass = !retrying && score !== null;
  const celebrate = showPass && passed;
  const good = score === null || retrying || passed;
  return (
    <div className="practice-root">
      {celebrate && <Confetti />}
      <div className="pr-top">
        <Link href={`/lessons/${lessonSlug}`} className="pr-close" aria-label="Thoát về bài học"><span aria-hidden="true">✕</span></Link>
        <span className="pr-position">{retrying ? "Kết quả làm lại câu sai" : "Kết quả"}</span>
      </div>
      <h1 className="sr-only">{retrying ? "Kết quả làm lại câu sai" : "Hoàn thành bài tập"}</h1>

      <div className="pr-center">
        <Mascot mood={good ? "cheer" : "sad"} size={130} />
        <p className="pr-big" aria-hidden="true">{good ? "Bài hoàn thành!" : "Gần được rồi!"}</p>
        {!retrying && (
          <p className={`pr-pill ${passed ? "pr-pill-pass" : "pr-pill-fail"}`}>
            <span aria-hidden="true">{passed ? "✓ " : "✗ "}</span>
            {passed ? "Đạt" : `Chưa đạt (cần ${PASS_SCORE}%)`}
          </p>
        )}
        <div className="pr-stats">
          <div className="pr-stat pr-stat-xp"><b>XP</b><span>+{right * 10}</span></div>
          <div className="pr-stat pr-stat-right"><b>ĐÚNG</b><span>{right}/{graded}</span></div>
          <div className="pr-stat pr-stat-score"><b>ĐIỂM</b><span>{score === null ? "—" : `${score}%`}</span></div>
        </div>
        <p className="score pr-sub" role="status">{scoreLine(score)}</p>
        {timedOutCount > 0 && <p className="muted">Hết giờ: {timedOutCount} câu</p>}
        {retrying && firstRun && (
          <p className="muted">Điểm lần đầu vẫn giữ nguyên: {firstRun.results.length === 0 ? "—" : scoreLine(scoreOf(firstRun.results))}</p>
        )}
      </div>

      {wrong.length === 0 ? (
        <p className="feedback feedback-right">✓ Bạn không sai câu nào.</p>
      ) : (
        <section aria-labelledby="wrong-heading" className="pr-wrong-wrap">
          <h2 id="wrong-heading">Câu sai ({wrong.length})</h2>
          <ol className="wrong-list">
            {wrong.map((r) => {
              const exercise = exercises[r.levelIndex];
              if (!exercise) return null;
              const explanation = explanationText(exercise, r.itemIndex);
              const timedOut = r.timedOut === true;
              const answer = responseText(exercise, r.itemIndex, r.response);
              return (
                <li key={`${r.levelIndex}:${r.itemIndex}`} className="feedback feedback-wrong">
                  {timedOut && <p className="timeout-tag"><span aria-hidden="true">⏰ </span>Hết giờ</p>}
                  <p><strong><InlineText text={promptText(exercise, r.itemIndex)} /></strong></p>
                  <p>Bạn trả lời: {timedOut && answer === "" ? "(hết giờ)" : (answer || "(trống)")}</p>
                  <p>Đáp án đúng: <strong>{correctAnswerText(exercise, r.itemIndex)}</strong></p>
                  {explanation && <p><InlineText text={explanation} /></p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <div className="pr-foot pr-stack">
        {failedFull ? (
          <>
            <button type="button" className="btn btn-block" onClick={onRestart}>Làm lại cả bài</button>
            {wrong.length > 0 && (
              <>
                <button type="button" className="btn btn-secondary btn-block" onClick={onRetryWrong}>Làm lại câu sai</button>
                <p className="muted note">Làm lại câu sai chỉ để ôn, không làm bài đạt.</p>
              </>
            )}
          </>
        ) : (
          <>
            {wrong.length > 0 && (
              <button type="button" className="btn btn-block" onClick={onRetryWrong}>Làm lại câu sai</button>
            )}
            <button type="button" className="btn btn-secondary btn-block" onClick={onRestart}>Làm lại cả bài</button>
          </>
        )}
        {nextAction}
      </div>
    </div>
  );
};
