import type { DuelXp } from "../../duel/rules";
import type { Seat } from "../../duel/state";
import type { MemoryMatchView } from "./api";
import type { MemoryDuelMatch } from "./state";

/** Stub until FEAT-029 T3: what `seat` may see of a match. */
export const memoryMatchView: (match: MemoryDuelMatch, seat: Seat, xp?: DuelXp) => MemoryMatchView = () => {
  throw new Error("Lật thẻ duel is not implemented yet");
};
