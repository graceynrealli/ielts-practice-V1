import { COURSE_PASS_PERCENT } from "@ielts/shared";
import Link from "next/link";
import { Mascot } from "../practice/mascot";
import { SaveLine, type Save } from "./save-line";

export const QuizResult = ({ grade, save, deckId, onAgain, onReview, onRetry }: {
  grade: { right: number; total: number; score: number; passed: boolean }; save: Save; deckId: string;
  onAgain: () => void; onReview: () => void; onRetry: () => void;
}) => {
  const xp = grade.passed && save.status === "saved" && save.xp > 0 ? save.xp : null;
  // A failed run has nothing to report beyond a save that did not go through.
  const line = xp === null && (grade.passed || save.status !== "saved");
  return (
    <div className="course-done">
      <Mascot mood={grade.passed ? "cheer" : "sad"} size={170} />
      <h1>{grade.passed ? "Hoàn thành bài tập" : "Chưa đạt, thử lại nhé"}</h1>
      <div className="course-stats">
        <p className="course-stat course-stat-sky"><strong>{grade.score}%</strong><span className="sub">{grade.right}/{grade.total} câu đúng</span></p>
        {xp === null ? null : <p className="course-stat course-stat-sun" role="status"><strong>+{xp} XP</strong><span className="sub">XP nhận được</span></p>}
      </div>
      {grade.passed ? null : <p className="sub">Đạt từ {COURSE_PASS_PERCENT}%</p>}
      {line ? <SaveLine save={save} onRetry={onRetry} /> : null}
      <Link className="btn btn-block" href={`/course/${deckId}`}>Về lộ trình</Link>
      <button type="button" className="btn btn-secondary btn-block" onClick={onAgain}>Làm lại bài</button>
      <button type="button" className="course-link" onClick={onReview}>Xem lại bài làm</button>
    </div>
  );
};
