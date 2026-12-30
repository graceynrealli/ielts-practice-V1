import { MEMORY_DUEL_RULES as RULES, type MemoryDuelView } from "@ielts/shared";

import { api } from "../../../lib/api";
import { defineDuelUi, type DuelMatchProps } from "../duel/types";
import { Play } from "./play";
import { Result } from "./result";
import { LEAVE_WARNING, RULES_TEXT } from "./text";

/** A match after its countdown: the board, then the result. */
function Match(props: DuelMatchProps<MemoryDuelView>) {
  const match = props.view.match!;
  return match.result ? <Result key={match.matchId} {...props} /> : <Play key={match.matchId} {...props} />;
}

/** Đấu Lật thẻ: its screens in the duel frame (FEAT-029 T4). */
export const memoryDuelUi = defineDuelUi<MemoryDuelView, null>({
  title: "Đấu Lật thẻ",
  tagline: "2 người, chung một bàn, lật theo lượt",
  // A rough filter: the server also checks word lengths and answers NOT_ENOUGH_WORDS.
  loadTopics: async () => (await api.getGameTopics()).filter((topic) => topic.count >= RULES.pairs).map((topic) => topic.key),
  Options: null,
  defaultOptions: null,
  createInput: (topic) => (topic ? { game: "memory", topic } : { game: "memory" }),
  settingsSummary: (_view, topicName) => `${topicName} · ${RULES.pairs} cặp · ${RULES.turnMs / 1000} giây mỗi lượt`,
  rulesText: RULES_TEXT,
  leaveWarning: LEAVE_WARNING,
  Match,
});
