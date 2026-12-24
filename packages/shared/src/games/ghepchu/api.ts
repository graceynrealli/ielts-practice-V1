import { z } from "zod";

/** Shapes of the Ghép chữ endpoints (FEAT-022 api-contract). */
const wordIndex = z.number().int().min(0).max(19);
const count = z.number().int().min(0);

export const ghepChuOutcomeSchema = z.enum(["clean", "helped", "revealed"]);

export const ghepChuCheckResultSchema = z.object({
  correct: z.boolean(),
  wrongCount: count,
  canReveal: z.boolean(),
  streak: count,
  hints: count,
  added: count,
});
export type RoundCheckResult = z.infer<typeof ghepChuCheckResultSchema>;

export const ghepChuHintSchema = z.object({
  index: wordIndex,
  /** What sits in every blank now, in order. */
  filled: z.array(z.string().length(1).nullable()).max(12),
  /** Which hint of this word it is, so a resend is not charged twice. */
  use: z.number().int().min(1).max(2),
});
export type GhepChuHint = z.infer<typeof ghepChuHintSchema>;

export const ghepChuHintResultSchema = z.object({ position: count, letter: z.string(), hints: count, used: count, max: count });
export type GhepChuHintResult = z.infer<typeof ghepChuHintResultSchema>;

export const ghepChuRevealSchema = z.object({ index: wordIndex });
export const ghepChuRevealResultSchema = z.object({ revealed: z.literal(true) });

export const ghepChuGiftSchema = z.object({ tzOffsetMinutes: z.coerce.number().int().min(-720).max(840).default(420) });
export const ghepChuGiftResultSchema = z.object({ hints: count, added: count });
export type GhepChuGiftResult = z.infer<typeof ghepChuGiftResultSchema>;

export const ghepChuTopicSchema = z.object({ key: z.string(), total: count, learned: count, stars: count });
export type GhepChuTopic = z.infer<typeof ghepChuTopicSchema>;
export const ghepChuProgressSchema = z.object({ hints: count, hintCap: count, giftAvailable: z.boolean(), topics: z.array(ghepChuTopicSchema) });
export type GhepChuProgress = z.infer<typeof ghepChuProgressSchema>;

export const ghepChuPuzzleSchema = z.object({
  wordId: z.string(),
  word: z.string(),
  meaningVi: z.string(),
  pos: z.string(),
  topic: z.string(),
  exampleEn: z.string(),
  length: count,
  slots: z.array(z.string().nullable()),
  tiles: z.array(z.string()),
  maxHints: count,
});
export const ghepChuRoundSchema = z.object({ roundId: z.string(), game: z.literal("ghepchu"), hints: count, puzzles: z.array(ghepChuPuzzleSchema).min(1) });
export type GhepChuRound = z.infer<typeof ghepChuRoundSchema>;

export const ghepChuSummarySchema = z.object({
  stars: count,
  hints: count,
  added: count,
  words: z.array(z.object({ wordId: z.string(), outcome: ghepChuOutcomeSchema })),
});
export type GhepChuSummary = z.infer<typeof ghepChuSummarySchema>;

/** Error codes of the 409 answers. */
export const GHEPCHU_ERRORS = { noHints: "NO_HINTS", wordLimit: "WORD_LIMIT", wordDone: "WORD_DONE" } as const;
