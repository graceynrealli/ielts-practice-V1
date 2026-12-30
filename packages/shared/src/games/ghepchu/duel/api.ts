import { z } from "zod";
import {
  duelBasePlayerSchema, duelBaseResultShape, duelBaseViewShape, duelCountSchema as count, duelMatchStatusSchema, duelSeatSchema as seat,
} from "../../duel/api";

/** Shapes of the Ghép chữ duel's own messages (FEAT-024 api-contract); the rest is in `games/duel/api.ts`. */
export {
  DUEL_CODE_ALPHABET, DUEL_CODE_LENGTH, duelAckSchema, duelConfigSchema, duelCreateRoomSchema, duelHandshakeSchema, duelJoinSchema,
  duelReadySchema, duelReportSchema, duelRoomRefSchema, duelTicketSchema,
  type DuelConfig, type DuelCreateRoom, type DuelReply, type DuelReportInput, type DuelRoomRef, type DuelTicket,
} from "../../duel/api";

const letter = z.string().length(1);
const turnShape = { actionId: z.string().uuid(), matchId: z.string().max(64), roundIndex: z.number().int().min(0).max(19) };
export const duelSubmitSchema = z.object({ ...turnShape, letters: z.array(letter).max(12) });
export const duelHintSchema = z.object({ ...turnShape, filled: z.array(letter.nullable()).max(12) });

const playerSchema = duelBasePlayerSchema.extend({ submitted: z.boolean(), hintsLeft: count });

/** Strict: a puzzle carrying its answer must fail. */
const puzzleSchema = z
  .object({ length: count, meaningVi: z.string(), pos: z.string(), topic: z.string(), slots: z.array(z.string().nullable()), tiles: z.array(z.string()), maxHints: count })
  .strict();

const matchSchema = z.object({
  matchId: z.string(),
  status: duelMatchStatusSchema,
  roundIndex: count,
  total: count,
  phase: z.enum(["open", "reveal"]),
  deadlineAt: z.string(),
  puzzle: puzzleSchema.nullable(),
  yourResult: z.object({ correct: z.boolean(), letters: z.array(z.string()) }).nullable(),
  openedHints: z.array(z.object({ position: count, letter: z.string() })),
  reveal: z
    .object({ word: z.string(), answers: z.array(z.object({ seat, letters: z.array(z.string()).nullable(), correct: z.boolean(), ms: z.number().nullable() })) })
    .nullable(),
  result: z.object({ ...duelBaseResultShape, words: z.array(z.object({ word: z.string(), meaningVi: z.string(), correct: z.array(z.boolean()) })) }).nullable(),
});

export const duelViewSchema = z.object({
  ...duelBaseViewShape,
  game: z.literal("ghepchu"),
  settings: z.object({ topic: z.string().nullable(), size: count }),
  players: z.array(playerSchema),
  match: matchSchema.nullable(),
});
export type DuelView = z.infer<typeof duelViewSchema>;
