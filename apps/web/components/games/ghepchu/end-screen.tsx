import { GHEPCHU_RULES, type GhepChuPuzzle, type RoundResult } from "@ielts/shared";
import { speak } from "../../../lib/speak";
import { Confetti } from "../../practice/confetti";
import { Mascot } from "../../practice/mascot";
import { BonusLine } from "../bonus-line";

type EndScreenProps = {
  result: RoundResult;
  puzzles: readonly GhepChuPuzzle[];
  isReview: boolean;
  onExit: () => void;
  onReview: () => void;
  onNewRound: () => void;
};

export const EndScreen = ({ result, puzzles, isReview, onExit, onReview, onNewRound }: EndScreenProps) => {
  const summary = result.ghepchu;
  const words = summary?.words ?? [];
  const weak = words.filter((w) => w.outcome !== "clean");
  const solved = words.filter((w) => w.outcome !== "revealed").length;
  const stars = summary?.stars ?? 0;
  const rows = [...weak, ...words.filter((w) => w.outcome === "clean")];
  return (
    <div className="gc">
      {stars > 1 && <Confetti />}
      <div className="gc-column gc-center">
        <Mascot mood={stars > 1 ? "cheer" : "happy"} size={112} />
        <p className="gc-big" aria-label={`${stars} sao`}>{"★".repeat(stars)}{"☆".repeat(3 - stars)}</p>
        <div className="gc-card">
          <p>Ghép được {solved}/{words.length} từ · +{result.xpAwarded} XP</p>
          <BonusLine xpBonus={result.xpBonus} />
          <p>Gợi ý nhận thêm: +{summary?.added ?? 0} 💡 (đang có {summary?.hints ?? 0})</p>
          {summary?.hints === GHEPCHU_RULES.hintCap && <p>Kho gợi ý đã đầy.</p>}
          {result.reason === "too_fast" && <p>Ván này quá nhanh nên chưa được tính XP.</p>}
          {!result.reason && result.xpEarned > result.xpAwarded && <p>Hôm nay bạn đã đạt trần XP từ game, vẫn chơi tiếp được.</p>}
        </div>
        {weak.length > 0 && (
          <button type="button" className="gc-primary" onClick={onReview}>
            Ôn {weak.length} từ{!isReview && weak.length >= GHEPCHU_RULES.reviewMinWords ? ` để nhận +${GHEPCHU_RULES.reviewBonus} 💡` : ""}
          </button>
        )}
        <button type="button" className="gc-primary" onClick={onNewRound}>Ván mới</button>
        <button type="button" onClick={onExit}>Về bản đồ</button>
        <ul className="gc-list">
          {rows.map(({ wordId, outcome }) => {
            const puzzle = puzzles.find((p) => p.wordId === wordId);
            if (!puzzle) return null;
            return (
              <li key={wordId} data-outcome={outcome}>
                <span>{puzzle.word}<small>{puzzle.meaningVi}{outcome === "clean" ? "" : " · nên ôn"}</small></span>
                <button type="button" onClick={() => speak(puzzle.word, true)} aria-label={`Nghe ${puzzle.word}`}>🔊</button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
