import type { DuelXp } from "../../duel/rules";
import type { Seat } from "../../duel/state";
import type { WordSearchMatchView } from "./api";
import type { WordSearchDuelMatch } from "./state";

/** Stub until FEAT-030 T1: what `seat` may see of a match. */
export const wordSearchMatchView: (match: WordSearchDuelMatch, seat: Seat, xp?: DuelXp) => WordSearchMatchView = () => {
  throw new Error("Tìm từ duel is not implemented yet");
};
