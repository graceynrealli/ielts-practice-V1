import { MEMORY_DUEL_RULES as RULES, type DuelSessionReply, type MemoryDuelView } from "@ielts/shared";
import { duelAckText } from "../../../lib/games/duel-client";

/** What the Lật thẻ duel says. */

export const LOST_NOTE = "Quá giờ thì bạn thắng. Nếu chưa ai lật thẻ nào thì trận được huỷ.";
export const LEAVE_WARNING = "Nếu chưa ai lật thẻ nào thì trận được huỷ, không ai thua.";
export const RULES_TEXT = `Mỗi lượt ${RULES.turnMs / 1000} giây để lật 2 thẻ: một từ tiếng Anh, một nghĩa. Trúng cặp được lật tiếp. Ai nhiều cặp hơn thắng.`;

export const memoryAckText = (reply: DuelSessionReply): string | null =>
  duelAckText(reply, { TOO_LATE: "Hết giờ, thẻ đó không được tính.", WRONG_ROUND: "Đã sang lượt khác rồi." });

type Turn = { mine: boolean; name: string; phase: "turn" | "show"; hit: boolean; timeUp: boolean; boardDone: boolean };

/** Whose turn it is, said at all times. */
export const turnText = ({ mine, name, phase, hit, timeUp, boardDone }: Turn): string => {
  if (boardDone) return "Hết bàn! Đang tính kết quả…";
  if (phase === "show") return `${mine ? "Bạn" : name} chưa khớp. Nhớ chỗ nhé!`;
  if (timeUp) return "Hết giờ!";
  if (hit) return mine ? "Trúng cặp! Bạn lật tiếp" : `${name} trúng cặp, lật tiếp`;
  return mine ? "Lượt của bạn" : `Lượt của ${name}`;
};

export const helpText = (mine: boolean, name: string): string =>
  mine ? "Lật 2 thẻ: từ tiếng Anh và nghĩa. Trúng cặp được lật tiếp." : `Nhìn kỹ thẻ ${name} lật và nhớ vị trí.`;

type Card = NonNullable<MemoryDuelView["match"]>["cards"][number];
type Face = { side: "word" | "meaning"; text: string };

export const cardLabel = (card: Card, you: number, name: string): string => {
  const start = `Thẻ ${card.position + 1}`;
  if (card.state === "down") return `${start}, đang úp`;
  if (card.state === "up") return `${start}: ${card.text}`;
  return `${start}: ${card.text}, ${card.takenBy === you ? "bạn" : name} đã lấy`;
};

export const faceOf = (card: Card): Face | null => (card.state === "down" ? null : { side: card.side, text: card.text });

export const faceUpKey = (cards: readonly Card[]): string => cards.filter((card) => card.state !== "down").map((card) => card.position).join(",");

/** The cards that were not face up in `before` (a `faceUpKey`), for a screen reader; "" when none was turned. */
export const turnedText = (cards: readonly Card[], before: string): string => {
  const were = new Set(before.split(","));
  return cards.flatMap((card) => (card.state === "down" || were.has(String(card.position)) ? [] : [`Thẻ ${card.position + 1}: ${card.text}`])).join(". ");
};
