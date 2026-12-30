import type { DuelGame } from "@ielts/shared";
import type { AppConfig } from "../../config";

/** DUEL_ENABLED turns every duel on or off; each newer game has a switch of its own on top. */
export const isGameEnabled = (config: AppConfig, game: DuelGame): boolean => {
  const own: Record<DuelGame, boolean> = { ghepchu: true, memory: config.duelMemoryEnabled, wordsearch: config.duelWordsearchEnabled };
  return config.duelEnabled && own[game];
};
