import { z } from "zod";
import { duelBaseResultShape, duelBaseViewShape, duelCountSchema as count, duelMatchStatusSchema, duelSeatSchema as seat } from "../../duel/api";

/** Shapes of the Tìm từ duel's own messages (FEAT-030 api-contract). */

const index = z.number().int().min(0).max(8);
/** [row, column] from 0. */
export const wordSearchCellSchema = z.tuple([index, index]);
export type WordSearchCell = z.infer<typeof wordSearchCellSchema>;

export const wordSearchClaimSchema = z.object({ actionId: z.string().uuid(), matchId: z.string().max(64), start: wordSearchCellSchema, end: wordSearchCellSchema });
export type WordSearchClaim = z.infer<typeof wordSearchClaimSchema>;

/** Strict: no example sentence or sound, which would give a word away. */
export const wordSearchClueSchema = z
  .object({
    index: count,
    meaningVi: z.string(),
    length: count,
    firstLetter: z.string().optional(),
    word: z.string().optional(),
    takenBy: seat.nullable(),
    start: wordSearchCellSchema.optional(),
    end: wordSearchCellSchema.optional(),
  })
  .strict();
export type WordSearchClue = z.infer<typeof wordSearchClueSchema>;

export const wordSearchMatchViewSchema = z
  .object({
    matchId: z.string(),
    status: duelMatchStatusSchema,
    level: z.enum(["easy", "mid"]),
    size: z.union([z.literal(8), z.literal(9)]),
    deadlineAt: z.string(),
    cells: z.array(z.array(z.string())),
    words: z.array(wordSearchClueSchema),
    result: z
      .object({
        ...duelBaseResultShape,
        words: z.array(z.object({ word: z.string(), meaningVi: z.string(), takenBy: seat.nullable(), start: wordSearchCellSchema, end: wordSearchCellSchema })),
      })
      .nullable(),
  })
  .strict();
export type WordSearchMatchView = z.infer<typeof wordSearchMatchViewSchema>;

export const wordSearchDuelViewSchema = z.object({ ...duelBaseViewShape, game: z.literal("wordsearch"), match: wordSearchMatchViewSchema.nullable() });
export type WordSearchDuelView = z.infer<typeof wordSearchDuelViewSchema>;
