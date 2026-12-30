import type { DuelBaseResult, DuelRoomView, DuelSessionReply } from "@ielts/shared";
import { duelAckText, roomSeats } from "./duel-client";

/** What the play and result screens of the duel say and show, without any UI. */

/** The level score of Ghép chữ goes to whoever was faster. */
export const TIE_DETAIL = "Bằng điểm, người ghép đúng nhanh hơn thắng.";

/** Left the room, as opposed to lost the connection: that one still holds the seat until graceEndsAt. */
export const opponentGone = (view: DuelRoomView): boolean => {
  const { other } = roomSeats(view);
  return other !== null && !other.connected && other.graceEndsAt === null;
};

/** The room as a waiting room again, after a match the other one walked out of. */
export const waitingView = <V extends DuelRoomView>(view: V): V => ({
  ...view,
  match: null,
  players: view.players.filter((player) => player.seat === view.you || player.connected || player.graceEndsAt !== null),
});

export type DuelOutcome = { title: string; detail: string; mood: "cheer" | "happy" | "sad" };

/** `tieDetail` says how the game broke a level score. */
export const duelOutcome = (view: DuelRoomView, tieDetail: string): DuelOutcome => {
  const result = view.match?.result;
  if (!result || view.match?.status === "cancelled") {
    return { title: "Trận đã huỷ", detail: "Trận dừng giữa chừng. Không ai thắng, không tính XP.", mood: "happy" };
  }
  const { me, other } = roomSeats(view);
  const title = result.winnerSeat === null ? "Hoà nhau!" : result.winnerSeat === view.you ? "Bạn thắng!" : "Bạn thua rồi";
  const mood = result.winnerSeat === null ? "happy" : result.winnerSeat === view.you ? "cheer" : "sad";
  let detail = "";
  if (result.endReason === "left") detail = "Bạn kia đã rời trận.";
  else if (result.endReason === "disconnect_timeout") detail = "Bạn kia mất kết nối quá lâu.";
  else if (result.winnerSeat !== null && me?.score === other?.score) detail = tieDetail;
  return { title, detail, mood };
};

export const resultText = (view: DuelRoomView): DuelOutcome => duelOutcome(view, TIE_DETAIL);

/** `score` only matters for an API without `capReached`, where each right word earned 1 XP. */
export const xpText = (result: DuelBaseResult, score: number, cancelled: boolean): string => {
  if (cancelled) return "Trận này không tính XP.";
  // The server sends zeros until it has written the XP.
  if (result.dailyCap === 0) return "Đang tính XP…";
  if (result.capReached ?? (result.xpAwarded < score && result.dailyXpToday >= result.dailyCap)) {
    // A cap of 0 is sent as 1 (older clients read 0 as "still counting"): then no number is named.
    const cap = result.dailyXpToday >= result.dailyCap ? `${result.dailyCap} XP` : "XP";
    return `+${result.xpAwarded} XP. Hôm nay bạn đã đạt trần ${cap} từ game.`;
  }
  return `+${result.xpAwarded} XP`;
};

/** The word letter by letter: shown letters stay, `letters` fill the blanks in order, "" where there is none. */
export const builtWord = (slots: readonly (string | null)[], letters: readonly string[]): string[] => {
  let next = 0;
  return slots.map((shown) => shown ?? letters[next++] ?? "");
};

export const secondsText = (ms: number): string => `${(ms / 1000).toFixed(1).replace(".", ",")} giây`;

export const hintButton = ({ hintsLeft, opened, maxHints }: { hintsLeft: number; opened: number; maxHints: number }): { disabled: boolean; note: string } => {
  if (opened >= maxHints) return { disabled: true, note: "Phần còn lại tự ghép" };
  if (hintsLeft < 1) return { disabled: true, note: "Hết lượt" };
  return { disabled: false, note: `Còn ${hintsLeft} lượt cả trận` };
};

/** Ghép chữ speaks of words. */
export const ghepChuAckText = (reply: DuelSessionReply): string | null =>
  duelAckText(reply, { TOO_LATE: "Hết giờ từ này rồi.", WRONG_ROUND: "Trận đã sang từ khác." });

/**
 * What to say after asking for a hint; null when a letter opened. WORD_LIMIT has two meanings: the word already had all
 * its hints (free), or at most one blank is still wrong or empty, which the server charges for without opening a letter.
 * `opened` is what the word had when the hint was asked for.
 */
export const hintProblem = (reply: DuelSessionReply, { opened, maxHints }: { opened: number; maxHints: number }): string | null =>
  !reply.ok && reply.code === "WORD_LIMIT" && opened < maxHints
    ? "Chỉ còn nhiều nhất 1 chữ sai hoặc thiếu, bạn tự kiểm tra nhé. Đã tính 1 lượt gợi ý."
    : ghepChuAckText(reply);
