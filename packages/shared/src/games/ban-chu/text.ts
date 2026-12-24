import { BAN_CHU } from "./config";
import type { BanChuResult } from "./api";
import type { BanChuEvent } from "./turn";

export const BAN_CHU_TEXT = {
  title: "Bắn chữ",
  rules: [
    "Bắn vào từ tiếng Anh đúng nghĩa.",
    "Đúng thì nổ cả chùm cùng màu.",
    `Đúng ${BAN_CHU.score.bombEvery} lần liền được bóng nổ.`,
    "Bóng chạm vạch mất 1 tim. Hết tim là hết ván.",
  ],
  aimHint: "Kéo để ngắm, thả để bắn",
  bombReady: "Có bóng nổ!",
  boardCleared: `Sạch bảng! +${BAN_CHU.score.clearBonus}`,
  quitAsk: "Kết thúc ván này? Bạn vẫn được tính XP.",
  overTitle: (lives: number) => (lives ? "Kết thúc ván" : "Hết tim!"),
  record: (best: number, isNew: boolean) => (isNew ? `Kỷ lục mới: ${best}!` : `Kỷ lục: ${best}`),
  heartLost: (left: number) => ({ title: "Ối, mất 1 tim!", cheer: left > 1 ? "Cố lên nhé!" : "Tim cuối rồi!" }),
} as const;

const describeEvent = (event: BanChuEvent): string | null => {
  switch (event.type) {
    case "hit":
      return `${event.word.word} = ${event.word.meaningVi}`;
    case "miss":
      return `${event.word.meaningVi} là ${event.word.word}`;
    case "bombReady":
    case "boardCleared":
      return BAN_CHU_TEXT[event.type];
    default:
      return null;
  }
};

/** One line about a landed shot; the answer stays even when more happens after it (AC22). */
export const banChuMessage = (events: readonly BanChuEvent[]): string =>
  events.map(describeEvent).filter((line): line is string => line !== null).join("  ·  ");

/** The XP line of the result screen (AC30). */
export const banChuXpText = ({ xpEarned, xpAwarded, dailyXpToday, dailyCap, reason }: BanChuResult): string => {
  if (xpEarned > xpAwarded) return `+${xpAwarded} XP. Hôm nay bạn đã đạt trần XP từ game.`;
  const earned = `+${xpAwarded} XP (${dailyXpToday}/${dailyCap} hôm nay)`;
  return reason === "too_fast" ? `${earned}. Một số từ bắn quá nhanh nên chưa được tính.` : earned;
};
