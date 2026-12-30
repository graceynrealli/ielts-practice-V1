import type { FirstWin } from "./xp-config";

/** Lines of the first-ván bonus (FEAT-032 AC21, AC23), shared by web and app. */
export const firstWinLine = (firstWin: FirstWin | null): string | null => {
  if (!firstWin || firstWin.xp === 0) return null;
  return firstWin.claimed ? "Đã nhận thưởng ván đầu hôm nay" : `Ván đầu hôm nay: thưởng +${firstWin.xp} XP`;
};

export const bonusLine = (xpBonus: number | undefined): string | null => (xpBonus ? `Thưởng ván đầu ngày +${xpBonus} XP` : null);
