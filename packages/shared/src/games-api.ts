import { z } from "zod";
import type { GhepChuPuzzle, MemoryCard } from "./games";

export const gameKindSchema = z.enum(["memory", "ghepchu", "wordsearch"]);
export type GameKind = z.infer<typeof gameKindSchema>;

export const roundStartSchema = z.object({ game: gameKindSchema });
export type RoundStart = z.infer<typeof roundStartSchema>;

/** What the client reports when a ván ends. The server re-checks it; it never trusts a score from the client. */
export const roundCompleteSchema = z.object({
  /** Ghép chữ: the letters the learner placed into the empty slots, one array per word, in round order. */
  answers: z.array(z.array(z.string().length(1)).max(12)).max(10).optional(),
  /** Tìm từ: the words the learner found. */
  foundWords: z.array(z.string().max(12)).max(10).optional(),
  /** Lật thẻ: how many times two cards were turned over. */
  moves: z.number().int().min(0).max(500).optional(),
  durationMs: z.number().int().min(0).max(60 * 60 * 1000),
  tzOffsetMinutes: z.number().int().min(-720).max(840).default(420),
});
export type RoundComplete = z.infer<typeof roundCompleteSchema>;

/** Ghép chữ: ask whether the letters placed into the empty slots of one word are right. */
export const roundCheckSchema = z.object({
  index: z.number().int().min(0).max(9),
  letters: z.array(z.string().length(1)).max(12),
});
export type RoundCheck = z.infer<typeof roundCheckSchema>;
export type RoundCheckResult = { correct: boolean };

export type WordSearchRound = { size: number; cells: string[][]; words: string[] };

export type RoundCreated =
  | { roundId: string; game: "memory"; cards: MemoryCard[] }
  | { roundId: string; game: "ghepchu"; puzzles: GhepChuPuzzle[] }
  | { roundId: string; game: "wordsearch"; grid: WordSearchRound };

export type RoundResult = {
  roundId: string;
  completed: boolean;
  wordsDone: number;
  wordsTotal: number;
  /** XP the ván is worth before the daily cap. */
  xpEarned: number;
  /** XP actually added now (after the cap). */
  xpAwarded: number;
  dailyXpToday: number;
  dailyCap: number;
  /** Set when the result was not counted, e.g. "too_fast". */
  reason?: "too_fast" | "incomplete";
  /** Ghép chữ: the words not solved, revealed only once the ván is closed. */
  missed?: { word: string; meaningVi: string }[];
};
