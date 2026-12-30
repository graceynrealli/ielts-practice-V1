"use client";

import type { WordSearchDuelView } from "@ielts/shared";
import { DuelNotice } from "../duel/notice";
import type { DuelMatchProps } from "../duel/types";
import type { MatchState } from "./claims";
import { Play } from "./play";
import { Result } from "./result";
import { useClaimNews } from "./use-claim-news";

/** One match: the race, then the result. Keyed by match, so nothing carries over to a rematch. */
const Match = (props: DuelMatchProps<WordSearchDuelView>) => {
  const match = props.view.match as MatchState;
  const news = useClaimNews(match, props.view.you);
  if (match.result) return <Result {...props} />;
  if (match.cells.length === 0) return <DuelNotice game="wordsearch" text="Đang mở bảng…" />;
  return <Play {...props} news={news} />;
};

export const MatchScreen = (props: DuelMatchProps<WordSearchDuelView>) =>
  props.view.match ? <Match key={props.view.match.matchId} {...props} /> : null;
