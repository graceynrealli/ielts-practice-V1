import { z } from "zod";
import { duelBaseResultShape, duelBaseViewShape, duelCountSchema as count, duelMatchStatusSchema, duelSeatSchema as seat } from "../../duel/api";
import { MEMORY_STYLES } from "../style";
import { MEMORY_DUEL_RULES as RULES } from "./config";

/** Shapes of the Lật thẻ duel's own messages (FEAT-029 api-contract). */

const position = z.number().int().min(0).max(RULES.pairs * 2 - 1);

export const memoryFlipSchema = z.object({ actionId: z.string().uuid(), matchId: z.string().max(64), turn: count, position });
export type MemoryFlip = z.infer<typeof memoryFlipSchema>;

const face = { side: z.enum(["word", "meaning"]), text: z.string() };

/** Strict: a card that is down carrying anything of its face must fail. */
export const memoryCardViewSchema = z.discriminatedUnion("state", [
  z.object({ position, state: z.literal("down") }).strict(),
  z.object({ position, state: z.literal("up"), ...face }).strict(),
  z.object({ position, state: z.literal("taken"), ...face, takenBy: seat }).strict(),
]);
export type MemoryCardView = z.infer<typeof memoryCardViewSchema>;

export const memoryMatchViewSchema = z
  .object({
    matchId: z.string(),
    status: duelMatchStatusSchema,
    style: z.enum(MEMORY_STYLES),
    turn: count,
    turnSeat: seat,
    phase: z.enum(["turn", "show"]),
    deadlineAt: z.string(),
    cards: z.array(memoryCardViewSchema),
    result: z
      .object({ ...duelBaseResultShape, pairs: z.array(z.object({ word: z.string(), meaningVi: z.string(), takenBy: seat.nullable() })) })
      .nullable(),
  })
  .strict();
export type MemoryMatchView = z.infer<typeof memoryMatchViewSchema>;

export const memoryDuelViewSchema = z.object({ ...duelBaseViewShape, game: z.literal("memory"), match: memoryMatchViewSchema.nullable() });
export type MemoryDuelView = z.infer<typeof memoryDuelViewSchema>;
