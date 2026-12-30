import { WORDSEARCH_DUEL_RULES as RULES, type WordSearchDuelView } from "@ielts/shared";

import { api } from "../../../lib/api";
import { defineDuelUi } from "../duel/types";
import { MatchScreen } from "./match-screen";

/** Đấu Tìm từ: its screens in the duel frame. */
export const wordSearchDuelUi = defineDuelUi<WordSearchDuelView, null>({
  title: "Đấu Tìm từ",
  tagline: "2 người, cùng bảng chữ, ai nhanh lấy trước",
  loadTopics: async () => (await api.getGameTopics()).filter((topic) => topic.count >= RULES.minWords).map((topic) => topic.key),
  Options: null,
  defaultOptions: null,
  createInput: (topic) => (topic ? { game: "wordsearch", topic } : { game: "wordsearch" }),
  settingsSummary: (_view, topic) => `${topic} · ${RULES.matchMs / 1000} giây · mức theo người có cấp thấp hơn`,
  rulesText: "Ai tìm trước lấy từ đó. Khoanh sai không trừ điểm. Bằng số từ thì ai đạt trước thắng.",
  leaveWarning: "Nếu chưa ai lấy được từ nào thì trận bị hủy, không ai thua.",
  Match: MatchScreen,
});
