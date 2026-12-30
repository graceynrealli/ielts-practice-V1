import type { DuelGame } from "@ielts/shared";
import { DUEL_PATHS } from "../../../lib/gate";

/** What the frame knows of every duel, with or without its screen package. */
export const DUEL_INFO: Record<DuelGame, { name: string; path: string; exitPath: string }> = {
  ghepchu: { name: "Ghép chữ", path: DUEL_PATHS.ghepchu, exitPath: "/games/ghepchu" },
  memory: { name: "Lật thẻ", path: DUEL_PATHS.memory, exitPath: "/games/memory" },
  wordsearch: { name: "Tìm từ", path: DUEL_PATHS.wordsearch, exitPath: "/games/wordsearch" },
};
