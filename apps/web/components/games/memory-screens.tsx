import { MEMORY_RULES, memoryReview, memoryStars, type MemoryGameState, type RoundResult } from "@ielts/shared";
import type { ReactNode } from "react";
import { Mascot, type MascotMood } from "../practice/mascot";
import { BonusLine } from "./bonus-line";
import { AppLink } from "../app-link";

export const MemorySheet = ({ mood, title, top = false, children }: { mood: MascotMood; title: string; top?: boolean; children: ReactNode }) => (
  <div className="mm-sheet" data-top={top}>
    <Mascot mood={mood} size={128} />
    <h2>{title}</h2>
    {children}
  </div>
);

const xpText = (result: RoundResult): string => {
  if (result.reason === "too_fast") return "Ván này quá nhanh nên chưa được tính XP.";
  if (result.reason === "incomplete") return `Ghép ít nhất ${MEMORY_RULES.stages[0].pairs} cặp để được XP.`;
  if (result.xpEarned > result.xpAwarded) return `+${result.xpAwarded} XP. Hôm nay bạn đã đạt trần XP từ game.`;
  return `+${result.xpAwarded} XP (${result.dailyXpToday}/${result.dailyCap} hôm nay)`;
};

export const MemoryResult = ({ state, result, onAgain }: { state: MemoryGameState; result: RoundResult; onAgain: () => void }) => {
  const pairs = state.matched.length;
  const stars = memoryStars(pairs);
  const review = memoryReview(state);
  return (
    <div className="mm">
      <MemorySheet mood={stars ? "cheer" : "happy"} title={stars === 3 ? "Xuất sắc!" : stars ? "Giỏi lắm!" : "Thử lại nhé!"} top>
        <div className="mm-stars" role="img" aria-label={`${stars} trên 3 sao`}>
          {[0, 1, 2].map((i) => <span key={i} data-on={i < stars}>★</span>)}
        </div>
        <dl className="mm-stats">
          <div><dt>điểm</dt><dd>{state.score}</dd></div>
          <div><dt>cặp đã ghép</dt><dd>{pairs}</dd></div>
          <div><dt>chuỗi dài nhất</dt><dd>{state.bestStreak}</dd></div>
        </dl>
        <p className="mm-xp">{xpText(result)}</p>
        <BonusLine xpBonus={result.xpBonus} className="mm-xp" />
        <button type="button" className="mm-btn" onClick={onAgain}>Chơi ván mới</button>
        <AppLink className="mm-btn mm-btn-alt" href="/games">Về danh sách game</AppLink>
        {review.length > 0 && (
          <>
            <p>Từ vừa gặp (màu đỏ là từ cần ôn)</p>
            <ul className="mm-words">
              {review.map((item) => (
                <li key={item.wordId} data-missed={item.missed}><strong lang="en">{item.word}</strong><span>{item.meaning}</span></li>
              ))}
            </ul>
          </>
        )}
      </MemorySheet>
    </div>
  );
};
