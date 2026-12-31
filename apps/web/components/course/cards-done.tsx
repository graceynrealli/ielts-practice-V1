import Link from "next/link";
import { Mascot } from "../practice/mascot";
import { SaveLine, type Save } from "./save-line";

export const CardsDone = ({ save, deckId, canPractice, onPractice, onReview, onRetry }: {
  save: Save; deckId: string; canPractice: boolean; onPractice: () => void; onReview: () => void; onRetry: () => void;
}) => (
  <div className="course-done">
    <Mascot mood="cheer" size={170} />
    <h1>Hoàn thành bài học</h1>
    {save.status === "saved" && save.xp > 0 ? (
      <p className="course-stat course-stat-sun" role="status"><strong>+{save.xp} XP</strong><span className="sub">XP nhận được</span></p>
    ) : (
      <SaveLine save={save} onRetry={onRetry} />
    )}
    {canPractice ? <button type="button" className="btn btn-block" onClick={onPractice}>Luyện tập</button> : null}
    {/* Leaving before the save ends could show the next lesson still locked. */}
    {save.status === "saving" ? (
      <button type="button" className="btn btn-secondary btn-block" disabled>Về lộ trình</button>
    ) : (
      <Link className="btn btn-secondary btn-block" href={`/course/${deckId}`}>Về lộ trình</Link>
    )}
    <button type="button" className="course-link" onClick={onReview}>Xem lại thẻ</button>
  </div>
);
