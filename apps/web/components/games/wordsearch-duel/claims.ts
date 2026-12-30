import { clueFor, type DuelSessionReply, type WordSearchDuelView } from "@ielts/shared";
import { duelAckText } from "../../../lib/games/duel-client";

/** What the Tìm từ duel says about words and refused claims. */

export type MatchState = NonNullable<WordSearchDuelView["match"]>;
export type Clue = MatchState["words"][number];

/** Seats are told apart by a mark and a name as well as by colour (AC11). */
export const SIDES = {
  mine: { color: "#ffd65c", mark: "★" },
  theirs: { color: "#8cc8ff", mark: "●" },
} as const;

export const UNCLAIMED_COLOR = "#d9d2bd";

export const sideOf = (takenBy: number, you: number): (typeof SIDES)[keyof typeof SIDES] => (takenBy === you ? SIDES.mine : SIDES.theirs);

/** The English word when the player may see it, else its first letter and blanks. */
export const clueText = ({ word, firstLetter = "", length }: Clue): string => word ?? clueFor("mid", firstLetter.padEnd(length, "_"));

/** The clue as a screen reader says it. */
export const clueLabel = ({ meaningVi, length, word, firstLetter }: Clue): string =>
  `Nghĩa: ${meaningVi}, ${length} chữ cái${word ? `, từ ${word}` : `, chữ đầu ${firstLetter ?? ""}`}`;

export const claimText = (reply: DuelSessionReply): string | null =>
  duelAckText(reply, {
    TOO_LATE: "Hết giờ rồi, đoạn này không được tính.",
    WRONG_ROUND: "Trận chưa mở hoặc đã sang ván khác. Bạn khoanh lại nhé.",
    RATE_LIMITED: "Bạn khoanh nhanh quá. Chờ một chút rồi khoanh lại.",
    OFFLINE: "Mất mạng nên chưa gửi được. Đoạn khoanh này không được tính.",
  });
