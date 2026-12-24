import { z } from "zod";
import { GHEPCHU_DUEL_RULES as RULES } from "./config";

/** Shapes of the duel's HTTP and socket messages (FEAT-024 api-contract). */

/** No I, O, 0 or 1: they are read wrongly. */
export const DUEL_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const DUEL_CODE_LENGTH = 6;

const letter = z.string().length(1);
const seat = z.union([z.literal(0), z.literal(1)]);
const count = z.number().int().min(0);

export const duelCreateRoomSchema = z.object({
  topic: z.string().regex(/^[a-z]+$/).optional(),
  size: z.union([z.literal(RULES.sizes[0]), z.literal(RULES.sizes[1]), z.literal(RULES.sizes[2])]),
});
export type DuelCreateRoom = z.infer<typeof duelCreateRoomSchema>;

export const duelJoinSchema = z.object({
  code: z.string().trim().toUpperCase().pipe(z.string().regex(new RegExp(`^[${DUEL_CODE_ALPHABET}]{${DUEL_CODE_LENGTH}}$`))),
});

export const duelRoomRefSchema = z.object({ roomId: z.string(), code: z.string() });
export type DuelRoomRef = z.infer<typeof duelRoomRefSchema>;

export const duelConfigSchema = z.object({ enabled: z.boolean() });
export const duelTicketSchema = z.object({ ticket: z.string(), expiresAt: z.string() });
export type DuelTicket = z.infer<typeof duelTicketSchema>;

export const duelReportSchema = z.object({ matchId: z.string().uuid(), block: z.boolean(), reason: z.enum(["nickname", "cheating", "other"]).optional() });
export type DuelReportInput = z.infer<typeof duelReportSchema>;

export const duelHandshakeSchema = z.object({ ticket: z.string().min(1).max(128), roomId: z.string().min(1).max(64) });

export const duelReadySchema = z.object({ ready: z.boolean() });
const turnShape = { actionId: z.string().uuid(), matchId: z.string().max(64), roundIndex: z.number().int().min(0).max(19) };
export const duelSubmitSchema = z.object({ ...turnShape, letters: z.array(letter).max(12) });
export const duelHintSchema = z.object({ ...turnShape, filled: z.array(letter.nullable()).max(12) });

export const duelAckSchema = z.union([
  z.object({ ok: z.literal(true) }),
  z.object({
    ok: z.literal(false),
    code: z.enum(["ROOM_FULL", "ROOM_CLOSED", "NOT_IN_ROOM", "NOT_OWNER", "NOT_READY", "WRONG_ROUND", "ALREADY_SUBMITTED", "TOO_LATE", "INCOMPLETE", "NO_HINTS", "WORD_LIMIT", "RATE_LIMITED", "INVALID"]),
  }),
]);

/** What a socket message is answered with: the rules' refusals, plus the transport's. */
export type DuelReply = z.infer<typeof duelAckSchema>;

const playerSchema = z.object({
  seat,
  nickname: z.string(),
  owner: z.boolean(),
  ready: z.boolean(),
  connected: z.boolean(),
  graceEndsAt: z.string().nullable(),
  score: count,
  submitted: z.boolean(),
  hintsLeft: count,
});

/** Strict: a puzzle carrying its answer must fail. */
const puzzleSchema = z
  .object({ length: count, meaningVi: z.string(), pos: z.string(), topic: z.string(), slots: z.array(z.string().nullable()), tiles: z.array(z.string()), maxHints: count })
  .strict();

const matchSchema = z.object({
  matchId: z.string(),
  status: z.enum(["countdown", "in_progress", "completed", "cancelled"]),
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
  result: z
    .object({
      winnerSeat: seat.nullable(),
      endReason: z.enum(["finished", "left", "disconnect_timeout", "cancelled"]),
      words: z.array(z.object({ word: z.string(), meaningVi: z.string(), correct: z.array(z.boolean()) })),
      xpAwarded: count,
      dailyXpToday: count,
      dailyCap: count,
    })
    .nullable(),
});

export const duelViewSchema = z.object({
  version: count,
  serverNow: z.string(),
  you: seat,
  roomId: z.string(),
  code: z.string(),
  roomStatus: z.enum(["waiting", "ready", "in_match", "closed", "expired"]),
  settings: z.object({ topic: z.string().nullable(), size: count }),
  players: z.array(playerSchema),
  match: matchSchema.nullable(),
});
export type DuelView = z.infer<typeof duelViewSchema>;
