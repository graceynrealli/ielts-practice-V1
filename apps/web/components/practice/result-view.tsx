import { DIFFICULTY_LABEL, isPassed, scoreOf, type Difficulty, type Exercise } from "@ielts/shared";
import Link from "next/link";
import "./practice.css";
import { lessonHref, levelButtonText, levelHref, pickerHref, RESULT_BUTTON_TEXT, resultPlan, type ResultButton } from "../../lib/practice-level";
import { NO_XP_LINE, xpLineText, type XpLine } from "../../lib/xp-line";
import { InlineText } from "../inline-text";
import { Confetti } from "./confetti";
import { Mascot } from "./mascot";
import { correctAnswerText, explanationText, promptText, responseText, wrongResults, type PracticeState } from "@ielts/shared";

export type { XpLine };

interface Props {
  lessonSlug: string;
  /** The level that was run; absent in the admin preview. */
  difficulty?: Difficulty;
  xpLine?: XpLine;
  exercises: readonly Exercise[];
  state: PracticeState;
  /** Results of the first full run, when `state` is a retry of it. */
  firstRun: PracticeState | null;
  nextSlug: string | null;
  /** Cấp that have questions in this lesson (other cấp to offer). */
  availableLevels?: readonly Difficulty[];
  onRetryWrong: () => void;
  onRestart: () => void;
}

const scoreLine = (score: number | null): string => (score === null ? "Bạn đã làm xong." : `Điểm: ${score}%`);

export const ResultView = ({ lessonSlug, difficulty, xpLine = NO_XP_LINE, exercises, state, firstRun, nextSlug, availableLevels = [], onRetryWrong, onRestart }: Props) => {
  const wrong = wrongResults(state);
  const retrying = state.mode === "retry";
  const score = scoreOf(state.results);
  const passed = isPassed(state.results);
  const timedOutCount = state.results.filter((r) => r.timedOut === true).length;
  const right = state.results.filter((r) => r.correct === true).length;
  const graded = state.results.filter((r) => r.correct !== null).length;
  const showPass = !retrying && score !== null;
  const celebrate = showPass && passed;
  const levelName = difficulty ? `Cấp ${DIFFICULTY_LABEL[difficulty]}` : null;
  const xpText = xpLineText(xpLine);
  const plan = resultPlan({ mode: state.mode, passed, wrongCount: wrong.length, hasNext: nextSlug !== null, difficulty, available: availableLevels });
  const renderButton = (b: ResultButton) => {
    const className = `btn${b.primary ? "" : " btn-secondary"} btn-block`;
    if (b.action === "next" && nextSlug) return <Link key="next" href={lessonHref(nextSlug)} className={className}>{RESULT_BUTTON_TEXT.next} →</Link>;
    if (b.action === "next" || b.action === "roadmap") return <Link key="roadmap" href="/roadmap" className={className}>{RESULT_BUTTON_TEXT.roadmap}</Link>;
    if (b.action === "level" && b.difficulty && difficulty) return <Link key={b.difficulty} href={levelHref(lessonSlug, b.difficulty)} className={className}>{levelButtonText(b.difficulty, difficulty)}</Link>;
    if (b.action === "level") return null;
    const onClick = b.action === "restart" ? onRestart : onRetryWrong;
    return <button key={b.action} type="button" className={className} onClick={onClick}>{RESULT_BUTTON_TEXT[b.action]}</button>;
  };
  const good = score === null || retrying || passed;
  return (
    <div className="practice-root">
      {celebrate && <Confetti />}
      <div className="pr-top">
        <Link href={difficulty ? pickerHref(lessonSlug) : `/lessons/${lessonSlug}`} className="pr-close" aria-label={difficulty ? "Thoát, chọn cấp khác" : "Thoát về bài học"}><span aria-hidden="true">✕</span></Link>
        <span className="pr-position">{levelName ? `${levelName} · ` : ""}{retrying ? "Kết quả làm lại câu sai" : "Kết quả"}</span>
      </div>
      <h1 className="sr-only">{levelName ? `${levelName}: ` : ""}{retrying ? "Kết quả làm lại câu sai" : passed ? "Đạt" : "Chưa đạt"}</h1>

      <div className="pr-center">
        <Mascot mood={good ? "cheer" : "sad"} size={130} />
        {levelName && <p className="pr-kicker">{levelName}</p>}
        <p className="pr-big" aria-hidden="true">{good ? "Bài hoàn thành!" : "Gần được rồi!"}</p>
        {!retrying && (
          <p className={`pr-pill ${passed ? "pr-pill-pass" : "pr-pill-fail"}`}>
            <span aria-hidden="true">{passed ? "✓ " : "✗ "}</span>
            {passed ? "Đạt" : "Chưa đạt (cần đúng hết)"}
          </p>
        )}
        <div className="pr-stats">
          {xpLine.kind === "earned" && <div className="pr-stat pr-stat-xp" aria-hidden="true"><b>XP</b><span>+{xpLine.xp}</span></div>}
          <div className="pr-stat pr-stat-right"><b>ĐÚNG</b><span>{right}/{graded}</span></div>
          <div className="pr-stat pr-stat-score"><b>ĐIỂM</b><span>{score === null ? "—" : `${score}%`}</span></div>
        </div>
        <p className="score pr-sub" role="status">{scoreLine(score)}</p>
        {xpText && <p className={`pr-xpline${xpLine.kind === "earned" ? " pr-xpline-earned" : ""}`} role="status">{xpText}</p>}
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
        {plan.forward.primary && renderButton(plan.forward)}
        <p className="pr-group">Làm cấp khác</p>
        {plan.other.map(renderButton)}
        {!plan.forward.primary && (
          <>
            <p className="pr-group">Sang bài tiếp theo</p>
            {renderButton(plan.forward)}
          </>
        )}
        {plan.forward.primary && difficulty && <Link href={pickerHref(lessonSlug)} className="link-btn">Chọn cấp khác</Link>}
        {state.mode === "full" && !passed && wrong.length > 0 && (
          <p className="muted note">Làm lại câu sai chỉ để ôn, không làm cấp này đạt.</p>
        )}
      </div>
    </div>
  );
};
