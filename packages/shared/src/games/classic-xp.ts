import { DEFAULT_GAME_DAILY_CAP } from "./core";
import { memoryXp } from "./memory";

export type GameXpConfig = { dailyCap: number; perWord: number; memoryMax: number };
export const DEFAULT_GAME_XP: GameXpConfig = { dailyCap: DEFAULT_GAME_DAILY_CAP, perWord: 1, memoryMax: 6 };

/** XP for a completed ván before the daily cap. Abandoned ván earn nothing. */
export const gameXpFor = (game: "memory" | "ghepchu" | "wordsearch", input: { completed: boolean; wordsDone: number; moves?: number }, config: GameXpConfig = DEFAULT_GAME_XP): number => {
  if (!input.completed) return 0;
  if (game === "memory") return memoryXp(input.wordsDone, input.moves, config.memoryMax);
  return input.wordsDone * config.perWord;
};
