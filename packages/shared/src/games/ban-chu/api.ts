import { z } from "zod";
import { BAN_CHU, BAN_CHU_GAME } from "./config";

/** Schemas of api-contract.yaml (FEAT-021). */
const { batch, minBatch, minLength, maxLength } = BAN_CHU.words;
const MAX_ID = 64;

export const banChuConfigSchema = z.object({ enabled: z.boolean() });
export type BanChuConfig = z.infer<typeof banChuConfigSchema>;

export const banChuWordSchema = z.object({
  id: z.string(),
  word: z.string().regex(new RegExp(`^[a-z]{${minLength},${maxLength}}$`)),
  meaningVi: z.string(),
});

export const banChuRoundSchema = z.object({
  roundId: z.string().uuid(),
  game: z.literal(BAN_CHU_GAME),
  words: z.array(banChuWordSchema).min(minBatch).max(batch),
});
export type BanChuRound = z.infer<typeof banChuRoundSchema>;

const idList = z.array(z.string().max(MAX_ID)).max(batch);

export const banChuCompleteSchema = z.object({
  correctWordIds: idList,
  seenWordIds: idList,
  tzOffsetMinutes: z.number().int().min(-720).max(840).default(420),
  /** Sent by clients that read XP above 8 (FEAT-032); the server caps the response for the others. */
  supportsConfiguredXp: z.boolean().optional(),
});
export type BanChuComplete = z.infer<typeof banChuCompleteSchema>;

const count = z.number().int().min(0);

export const banChuResultSchema = z.object({
  roundId: z.string(),
  wordsCounted: count,
  xpEarned: count,
  xpAwarded: count,
  xpBonus: count.optional(),
  capReached: z.boolean().optional(),
  xpMaxPerRound: z.number().int(),
  dailyXpToday: count,
  dailyCap: z.number().int(),
  reason: z.enum(["too_fast"]).optional(),
});
export type BanChuResult = z.infer<typeof banChuResultSchema>;
