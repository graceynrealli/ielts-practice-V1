import type { BaseMatch, DuelRoomState } from "../../duel/state";

/** Stub until FEAT-029 T3: add the board, the turn and who took what (plain JSON only). */
export type MemoryDuelMatch = BaseMatch;
export type MemoryDuelRoom = DuelRoomState<MemoryDuelMatch>;
