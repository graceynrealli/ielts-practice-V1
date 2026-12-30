"use client";

// In this order, wherever the package is first imported from.
import "../ghepchu/ghepchu.css";
import "../duel/duel.css";
import "./memory-duel.css";
import { MEMORY_DUEL_RULES as RULES, type MemoryDuelView } from "@ielts/shared";
import { getTopics } from "../../../lib/games/client";
import { defineDuelUi } from "../duel/types";
import { MatchScreen } from "./match-screen";
import { LEAVE_WARNING, RULES_TEXT } from "./text";

/** Đấu Lật thẻ: its screens in the duel frame (FEAT-029 T4). */
export const memoryDuelUi = defineDuelUi<MemoryDuelView, null>({
  title: "Đấu Lật thẻ",
  tagline: "2 người, chung một bàn, lật theo lượt",
  // A rough filter: the server also checks word lengths and answers NOT_ENOUGH_WORDS.
  loadTopics: async () => (await getTopics()).filter((topic) => topic.count >= RULES.pairs).map((topic) => topic.key),
  Options: null,
  defaultOptions: null,
  createInput: (topic) => (topic ? { game: "memory", topic } : { game: "memory" }),
  settingsSummary: (_view, topicName) => `${topicName} · ${RULES.pairs} cặp · ${RULES.turnMs / 1000} giây mỗi lượt`,
  rulesText: RULES_TEXT,
  leaveWarning: LEAVE_WARNING,
  Match: MatchScreen,
});
