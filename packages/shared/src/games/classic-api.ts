import { z } from "zod";
import { GHEPCHU_RULES } from "./ghepchu/config";
import { ghepChuSummarySchema } from "./ghepchu/api";
import type { GhepChuPuzzle } from "./ghepchu/puzzle";
import type { MemoryCard } from "./memory";
import { DEFAULT_MEMORY_STYLE, memoryStyleSchema, type MemoryStyle } from "./memory/style";
import { wordSearchLevelSchema } from "./wordsearch/levels";

export const gameKindSchema = z.enum(["memory", "ghepchu", "wordsearch"]);
export type GameKind = z.infer<typeof gameKindSchema>;

export const roundStartSchema = z.object({
  game: gameKindSchema,
  /** Tìm từ only; the server plays "easy" when left out. */
  level: wordSearchLevelSchema.optional(),
  /** Tìm từ and Ghép chữ: a topic key from GET /games/topics; left out mixes every topic. */
  topic: z.string().regex(/^[a-z]+$/).optional(),
  /** Ghép chữ only: how many words; the server deals 10 when left out. */
  size: z.union([z.literal(GHEPCHU_RULES.sizes[0]), z.literal(GHEPCHU_RULES.sizes[1]), z.literal(GHEPCHU_RULES.sizes[2])]).optional(),
  /** Ghép chữ only: a finished ván whose words that were not right first time are dealt again. */
  reviewOf: z.string().max(64).optional(),
});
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
  index: z.number().int().min(0).max(19),
  letters: z.array(z.string().length(1)).max(12),
  /** Which try of this word it is, so a resend is not counted twice. Web builds from before FEAT-022 send none. */
  attempt: z.number().int().min(1).optional(),
});
export type RoundCheck = z.infer<typeof roundCheckSchema>;

export const wordSearchEntrySchema = z.object({
  word: z.string(),
  meaningVi: z.string(),
  exampleEn: z.string(),
  /** Cell of the first letter, used by the hint. */
  row: z.number().int(),
  col: z.number().int(),
});
export type WordSearchEntry = z.infer<typeof wordSearchEntrySchema>;

export const wordSearchRoundSchema = z.object({
  level: wordSearchLevelSchema,
  size: z.number().int(),
  cells: z.array(z.array(z.string())),
  /** Kept as plain strings for clients from before `entries`. */
  words: z.array(z.string()),
  /** Same order as `words`. */
  entries: z.array(wordSearchEntrySchema),
});
export type WordSearchRound = z.infer<typeof wordSearchRoundSchema>;

export const wordSearchRoundCreatedSchema = z.object({ roundId: z.string(), game: z.literal("wordsearch"), grid: wordSearchRoundSchema });
export type WordSearchRoundCreated = z.infer<typeof wordSearchRoundCreatedSchema>;

export const gameTopicSchema = z.object({ key: z.string(), count: z.number().int() });
export type GameTopic = z.infer<typeof gameTopicSchema>;
/** GET /games/topics. */
export const topicsResultSchema = z.object({ topics: z.array(gameTopicSchema) });
export type TopicsResult = z.infer<typeof topicsResultSchema>;

export type RoundCreated =
  /** `cards` repeats the first board for web builds from before boards; remove it once none are open. */
  | { roundId: string; game: "memory"; style: MemoryStyle; boards: MemoryCard[][]; cards?: MemoryCard[] }
  | { roundId: string; game: "ghepchu"; puzzles: GhepChuPuzzle[]; hints: number }
  | WordSearchRoundCreated;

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
  /** First-ván bonus added now, on top of xpAwarded. */
  xpBonus?: number;
  capReached?: boolean;
  /** Set when the result was not counted, e.g. "too_fast". */
  reason?: "too_fast" | "incomplete";
  /** Ghép chữ only. */
  ghepchu?: z.infer<typeof ghepChuSummarySchema>;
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
  xpBonus: z.number().optional(),
  capReached: z.boolean().optional(),
  reason: z.enum(["too_fast", "incomplete"]).optional(),
  ghepchu: ghepChuSummarySchema.optional(),
});
