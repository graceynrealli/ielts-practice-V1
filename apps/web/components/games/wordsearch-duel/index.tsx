"use client";

// In this order, wherever the package is first imported from.
import "../ghepchu/ghepchu.css";
import "../duel/duel.css";
import "../wordsearch.css";
import "./play.css";
import { WORDSEARCH_DUEL_RULES as RULES, type WordSearchDuelView } from "@ielts/shared";
import { getTopics } from "../../../lib/games/client";
import { defineDuelUi } from "../duel/types";
import { MatchScreen } from "./match-screen";

/** Đấu Tìm từ: its screens in the duel frame. */
export const wordSearchDuelUi = defineDuelUi<WordSearchDuelView, null>({
  title: "Đấu Tìm từ",
  tagline: "2 người, cùng bảng chữ, ai nhanh lấy trước",
  loadTopics: async () => (await getTopics()).filter((topic) => topic.count >= RULES.minWords).map((topic) => topic.key),
  Options: null,
  defaultOptions: null,
  createInput: (topic) => (topic ? { game: "wordsearch", topic } : { game: "wordsearch" }),
  settingsSummary: (_view, topicName) => `${topicName} · ${RULES.matchMs / 1000} giây · mức theo người có cấp thấp hơn`,
  rulesText: "Ai tìm trước lấy từ đó. Khoanh sai không trừ điểm. Bằng số từ thì ai đạt trước thắng.",
  leaveWarning: "Nếu chưa ai lấy được từ nào thì trận được huỷ, không ai thua.",
  Match: MatchScreen,
});
