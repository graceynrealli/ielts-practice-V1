import type { DuelGameRules } from "../../duel/rules";
import type { MemoryFlip } from "./api";
import { MEMORY_DUEL_RULES as RULES } from "./config";
import type { MemoryDuelMatch } from "./state";
import { memoryMatchView } from "./view";

const notYet = (): never => {
  throw new Error("Lật thẻ duel is not implemented yet");
};

/** Stub until FEAT-029 T3. No match of this game can be started: its dealer refuses. */
export const memoryDuelRules: DuelGameRules<MemoryDuelMatch, unknown, MemoryFlip> = {
  xpPerPoint: RULES.xpPerPair,
  createMatch: notYet,
  open: notYet,
  act: notYet,
  tick: notYet,
  nextDeadline: notYet,
  hasPlay: notYet,
  scoreOf: notYet,
  view: memoryMatchView,
  record: notYet,
};
