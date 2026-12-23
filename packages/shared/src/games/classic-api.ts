import { z } from "zod";
import type { GhepChuPuzzle } from "./ghepchu";
import type { MemoryCard } from "./memory";
import { DEFAULT_MEMORY_STYLE, memoryStyleSchema, type MemoryStyle } from "./memory/style";

export const gameKindSchema = z.enum(["memory", "ghepchu", "wordsearch"]);
export type GameKind = z.infer<typeof gameKindSchema>;

export const roundStartSchema = z.object({ game: gameKindSchema });
export type RoundStart = z.infer<typeof roundStartSchema>;

/** Longest ván the API accepts. */
export const ROUND_MAX_DURATION_MS = 60 * 60 * 1000;

/** The duration to report: a ván left paused for hours must still be accepted. */
export const roundDurationMs = (startedAt: number, now: number): number => Math.min(Math.max(0, now - startedAt), ROUND_MAX_DURATION_MS);

/** What the client reports when a ván ends. The server re-checks it; it never trusts a score from the client. */
export const roundCompleteSchema = z.object({
  /** Ghép chữ: the letters the learner placed into the empty slots, one array per word, in round order. */
  answers: z.array(z.array(z.string().length(1)).max(12)).max(10).optional(),
  /** Tìm từ: the words the learner found. */
  foundWords: z.array(z.string().max(12)).max(10).optional(),
  /** Lật thẻ: pairs matched in the ván. */
  pairs: z.number().int().min(0).max(40).optional(),
  /** Lật thẻ: how many times two cards were turned over. */
  moves: z.number().int().min(0).max(500).optional(),
  durationMs: z.number().int().min(0).max(ROUND_MAX_DURATION_MS),
  tzOffsetMinutes: z.number().int().min(-720).max(840).default(420),
});
export type RoundComplete = z.infer<typeof roundCompleteSchema>;

/** Send failures that may pass later: signed out, timeout, rate limit. */
const RETRYABLE_STATUS = new Set([401, 408, 429]);

/** True when the server refuses the result itself, so sending it again cannot work. */
export const isPermanentSendError = (error: unknown): boolean => {
  const status = (error as { status?: unknown } | null | undefined)?.status;
  return typeof status === "number" && status >= 400 && status < 500 && !RETRYABLE_STATUS.has(status);
};

/** Ghép chữ: ask whether the letters placed into the empty slots of one word are right. */
export const roundCheckSchema = z.object({
  index: z.number().int().min(0).max(9),
  letters: z.array(z.string().length(1)).max(12),
});
export type RoundCheck = z.infer<typeof roundCheckSchema>;
export type RoundCheckResult = { correct: boolean };

export type WordSearchRound = { size: number; cells: string[][]; words: string[] };

export type RoundCreated =
  /** `cards` repeats the first board for web builds from before boards; remove it once none are open. */
  | { roundId: string; game: "memory"; style: MemoryStyle; boards: MemoryCard[][]; cards?: MemoryCard[] }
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
};

/** Response shapes the API client checks (Lật thẻ on mobile). */
export const memoryRoundSchema = z.object({
  roundId: z.string(),
  game: z.literal("memory"),
  // An API from before the setting sends none.
  style: memoryStyleSchema.default(DEFAULT_MEMORY_STYLE),
  boards: z.array(z.array(z.object({ cardId: z.string(), wordId: z.string(), side: z.enum(["word", "meaning"]), text: z.string() }))),
});
export type MemoryRound = z.infer<typeof memoryRoundSchema>;

export const roundResultSchema = z.object({
  roundId: z.string(),
  completed: z.boolean(),
  wordsDone: z.number(),
  wordsTotal: z.number(),
  xpEarned: z.number(),
  xpAwarded: z.number(),
  dailyXpToday: z.number(),
  dailyCap: z.number(),
  reason: z.enum(["too_fast", "incomplete"]).optional(),
});
