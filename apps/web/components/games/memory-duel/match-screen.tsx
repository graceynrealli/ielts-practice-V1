"use client";

import type { MemoryDuelView } from "@ielts/shared";
import type { DuelMatchProps } from "../duel/types";
import { Play } from "./play";
import { Result } from "./result";

/** A match after its countdown: the board, then the result. */
export const MatchScreen = (props: DuelMatchProps<MemoryDuelView>) => {
  const match = props.view.match;
  if (!match) return null;
  return match.result ? <Result key={match.matchId} {...props} /> : <Play key={match.matchId} {...props} />;
};
