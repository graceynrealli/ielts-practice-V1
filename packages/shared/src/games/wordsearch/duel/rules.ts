import type { DuelGameRules } from "../../duel/rules";
import type { WordSearchClaim } from "./api";
import { WORDSEARCH_DUEL_RULES as RULES } from "./config";
import type { WordSearchDuelMatch } from "./state";
import { wordSearchMatchView } from "./view";

const notYet = (): never => {
  throw new Error("Tìm từ duel is not implemented yet");
};

/** Stub until FEAT-030 T1. No match of this game can be started: its dealer refuses. */
export const wordSearchDuelRules: DuelGameRules<WordSearchDuelMatch, unknown, WordSearchClaim> = {
  xpPerPoint: RULES.xpPerWord,
  createMatch: notYet,
  open: notYet,
  act: notYet,
  tick: notYet,
  nextDeadline: notYet,
  hasPlay: notYet,
  scoreOf: notYet,
  view: wordSearchMatchView,
  record: notYet,
};
