import type { WordSearchDuelView } from "@ielts/shared";

import { LoadingView } from "../../state-view";
import type { DuelMatchProps } from "../duel/types";
import type { MatchState } from "./claims";
import { Play } from "./play";
import { Result } from "./result";
import { useClaimNews } from "./use-claim-news";

/** One match: the race, then the result. Keyed by match, so nothing carries over to a rematch. */
function Match(props: DuelMatchProps<WordSearchDuelView>) {
  const match = props.view.match as MatchState;
  const news = useClaimNews(match, props.view.you);
  if (match.result) return <Result {...props} />;
  if (match.cells.length === 0) return <LoadingView />;
  return <Play {...props} news={news} />;
}

export function MatchScreen(props: DuelMatchProps<WordSearchDuelView>) {
  return props.view.match ? <Match key={props.view.match.matchId} {...props} /> : null;
}
