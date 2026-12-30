import { z } from "zod";
import { GHEPCHU_DUEL_RULES } from "../ghepchu/duel/config";
import { DUEL_GAMES, type DuelGame } from "./config";
import type { DuelMatchStatus } from "./state";

/** Shapes of the messages every duel shares (FEAT-029 api-contract). Each game's own are in its `duel/api.ts`. */

/** No I, O, 0 or 1: they are read wrongly. */
export const DUEL_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const DUEL_CODE_LENGTH = 6;

export const duelGameSchema = z.enum(DUEL_GAMES);
export const duelSeatSchema = z.union([z.literal(0), z.literal(1)]);
export const duelCountSchema = z.number().int().min(0);

const topic = z.string().regex(/^[a-z]+$/).optional();
const sizes = GHEPCHU_DUEL_RULES.sizes;
/** `size` belongs to Ghép chữ; a body with no game is Ghép chữ. For other games a size is dropped. */
export const duelCreateRoomSchema = z.union([
  z.object({ game: z.literal("ghepchu").optional(), topic, size: z.union([z.literal(sizes[0]), z.literal(sizes[1]), z.literal(sizes[2])]) }),
  z.object({ game: z.enum(["memory", "wordsearch"]), topic }),
]);
export type DuelCreateRoom = z.infer<typeof duelCreateRoomSchema>;

/** The games a client says it can show; anything unknown is dropped. */
const clientGames = z.array(z.string()).max(10).optional();

/** A client that does not say knows only Ghép chữ. */
export const supportedGames = (games: readonly string[] | undefined): DuelGame[] =>
  games?.length ? DUEL_GAMES.filter((game) => games.includes(game)) : ["ghepchu"];

export const duelJoinSchema = z.object({
  code: z.string().trim().toUpperCase().pipe(z.string().regex(new RegExp(`^[${DUEL_CODE_ALPHABET}]{${DUEL_CODE_LENGTH}}$`))),
  games: clientGames,
});

export const duelRoomRefSchema = z.object({ roomId: z.string(), code: z.string(), game: duelGameSchema.default("ghepchu") });
export type DuelRoomRef = z.infer<typeof duelRoomRefSchema>;

/** `enabled` keeps its old meaning. A server that sends no `games` has no duel but Ghép chữ. */
export const duelConfigSchema = z
  .object({ enabled: z.boolean(), games: z.object({ ghepchu: z.boolean(), memory: z.boolean(), wordsearch: z.boolean() }).optional() })
  .transform(({ enabled, games }) => ({ enabled, games: games ?? { ghepchu: enabled, memory: false, wordsearch: false } }));
export type DuelConfig = z.infer<typeof duelConfigSchema>;

export const duelTicketSchema = z.object({ ticket: z.string(), expiresAt: z.string() });
export type DuelTicket = z.infer<typeof duelTicketSchema>;

export const duelReportSchema = z.object({ matchId: z.string().uuid(), block: z.boolean(), reason: z.enum(["nickname", "cheating", "other"]).optional() });
export type DuelReportInput = z.infer<typeof duelReportSchema>;

export const duelHandshakeSchema = z.object({ ticket: z.string().min(1).max(128), roomId: z.string().min(1).max(64), games: clientGames });

export const duelReadySchema = z.object({ ready: z.boolean() });

export const duelAckSchema = z.union([
  z.object({ ok: z.literal(true) }),
  z.object({
    ok: z.literal(false),
    code: z.enum([
      "ROOM_FULL", "ROOM_CLOSED", "NOT_IN_ROOM", "NOT_OWNER", "NOT_READY", "WRONG_ROUND", "ALREADY_SUBMITTED", "TOO_LATE", "INCOMPLETE",
      "NO_HINTS", "WORD_LIMIT", "RATE_LIMITED", "INVALID", "GAME_DISABLED", "NOT_YOUR_TURN", "CARD_UNAVAILABLE", "NO_WORD", "WORD_TAKEN",
    ]),
  }),
]);

/** What a socket message is answered with: the rules' refusals, plus the transport's. */
export type DuelReply = z.infer<typeof duelAckSchema>;

export const duelBasePlayerSchema = z.object({
  seat: duelSeatSchema,
  nickname: z.string(),
  owner: z.boolean(),
  ready: z.boolean(),
  connected: z.boolean(),
  graceEndsAt: z.string().nullable(),
  score: duelCountSchema,
});

export const duelMatchStatusSchema = z.enum(["countdown", "in_progress", "completed", "cancelled"]);

export const duelBaseResultShape = {
  winnerSeat: duelSeatSchema.nullable(),
  endReason: z.enum(["finished", "left", "disconnect_timeout", "cancelled"]),
  xpAwarded: duelCountSchema,
  dailyXpToday: duelCountSchema,
  /** 0 while the server has not written the XP yet. */
  dailyCap: duelCountSchema,
  xpBonus: duelCountSchema.optional(),
  capReached: z.boolean().optional(),
};

export type DuelBaseResult = z.infer<z.ZodObject<typeof duelBaseResultShape>>;

export const duelBaseViewShape = {
  version: duelCountSchema,
  serverNow: z.string(),
  you: duelSeatSchema,
  roomId: z.string(),
  code: z.string(),
  roomStatus: z.enum(["waiting", "ready", "in_match", "closed", "expired"]),
  settings: z.object({ topic: z.string().nullable(), size: duelCountSchema.optional() }),
  players: z.array(duelBasePlayerSchema),
};

export const duelBaseViewSchema = z.object({ game: duelGameSchema, ...duelBaseViewShape, match: z.unknown() });
export type BaseRoomView = z.infer<typeof duelBaseViewSchema>;

/** A room view as the screens' frame reads it: what the match of every game has. */
export type DuelRoomView = BaseRoomView & { match: { matchId: string; status: DuelMatchStatus; deadlineAt: string; result: DuelBaseResult | null } | null };
