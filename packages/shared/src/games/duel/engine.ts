import { DUEL_RULES, type DuelGame } from "./config";
import type { DuelAck, DuelErrorCode, DuelGameRules } from "./rules";
import {
  SEATS, isRunning, otherSeat,
  type BaseMatch, type DuelEndReason, type DuelPlayer, type DuelRoomState, type RoomSettings, type Seat,
} from "./state";

export type DuelRoomAction<D = unknown, A = unknown> =
  | { type: "join"; userId: string; nickname: string }
  | { type: "connect" | "disconnect" | "leave" | "rematch"; seat: Seat }
  | { type: "ready"; seat: Seat; ready: boolean }
  | { type: "start"; seat: Seat; matchId: string; deal: D }
  /** A move of the game being played. */
  | { type: "act"; seat: Seat; action: A }
  | { type: "tick" }
  /** The server came back up: nobody is connected any more. */
  | { type: "recover" };

const OK: DuelAck = { ok: true };
const fail = (code: DuelErrorCode): DuelAck => ({ ok: false, code });

const newPlayer = (userId: string, nickname: string, now: number): DuelPlayer =>
  ({ userId, nickname, ready: false, rematch: false, connected: false, disconnectedAt: now });

export type NewRoom<S extends RoomSettings> = { game: DuelGame; roomId: string; code: string; settings: S; userId: string; nickname: string };

export const createGameRoom = <M extends BaseMatch, S extends RoomSettings>(input: NewRoom<S>, now: number): DuelRoomState<M, S> => ({
  game: input.game,
  roomId: input.roomId,
  code: input.code,
  settings: input.settings,
  status: "waiting",
  ownerSeat: 0,
  players: [newPlayer(input.userId, input.nickname, now), null],
  match: null,
  version: 1,
  expiresAt: now + DUEL_RULES.roomTtlMs,
});

export const seatOf = (room: DuelRoomState, userId: string): Seat | null => SEATS.find((seat) => room.players[seat]?.userId === userId) ?? null;

const isOpen = (room: DuelRoomState): boolean => room.status !== "closed" && room.status !== "expired";

/** "ready" means the guest is waiting on the owner to start. */
const refreshStatus = (room: DuelRoomState): void => {
  if (!isOpen(room)) return;
  if (isRunning(room.match)) room.status = "in_match";
  else if (!room.players[0] && !room.players[1]) room.status = "closed";
  else room.status = room.players[otherSeat(room.ownerSeat)]?.ready && room.players[room.ownerSeat] ? "ready" : "waiting";
};

const endMatch = (room: DuelRoomState, match: BaseMatch, now: number, endReason: DuelEndReason, winnerSeat: Seat | null, forfeitedSeat: Seat | null = null): void => {
  match.status = endReason === "cancelled" ? "cancelled" : "completed";
  match.endReason = endReason;
  match.winnerSeat = winnerSeat;
  match.forfeitedSeat = forfeitedSeat;
  match.endedAt = now;
  room.expiresAt = now + DUEL_RULES.roomTtlMs;
  for (const player of room.players) {
    if (!player) continue;
    player.ready = false;
    player.rematch = false;
  }
};

/**
 * When an absent player loses the seat, or null. Someone waiting alone, before or after a match, keeps it until the room
 * expires: they have usually just left to send the code to a friend.
 */
const graceEnds = (room: DuelRoomState, seat: Seat): number | null => {
  const player = room.players[seat];
  if (!player || player.connected || player.disconnectedAt === null) return null;
  const other = room.players[otherSeat(seat)];
  if (!isRunning(room.match) && !other) return null;
  const own = player.disconnectedAt + DUEL_RULES.graceMs;
  // With both away from a running match, it is only given up once both are overdue.
  if (isRunning(room.match) && other && !other.connected && other.disconnectedAt !== null) return Math.max(own, other.disconnectedAt + DUEL_RULES.graceMs);
  return own;
};

/** As `graceEnds`, but null for a grace period that outlasts the match's own clock: that clock decides. */
const seatLostAt = <M extends BaseMatch>(rules: DuelGameRules<M, unknown, unknown>, room: DuelRoomState<M>, seat: Seat): number | null => {
  const ends = graceEnds(room, seat);
  const match = room.match;
  if (ends === null || !isRunning(match) || match.status !== "in_progress") return ends;
  const clock = rules.clockEndsAt?.(match);
  return clock !== undefined && ends >= clock ? null : ends;
};

/** One room of one game, being changed. */
class Change<M extends BaseMatch, S extends RoomSettings> {
  constructor(
    private readonly rules: DuelGameRules<M, unknown, unknown>,
    private readonly room: DuelRoomState<M, S>,
    private readonly now: number,
  ) {}

  /** A player is gone for good, on purpose or not. */
  private remove(seat: Seat, why: "left" | "disconnect_timeout"): void {
    const { room, now } = this;
    const match = room.match;
    if (isRunning(match)) {
      const stayed = otherSeat(seat);
      const nobodysFault = why === "disconnect_timeout" && (room.players[stayed]?.connected !== true || room.players[seat]?.droppedByServer === true);
      if (!this.rules.hasPlay(match) || nobodysFault) endMatch(room, match, now, "cancelled", null);
      else {
        this.rules.onForfeit?.(match, stayed);
        endMatch(room, match, now, why, stayed, seat);
      }
    }
    room.players[seat] = null;
    if (room.ownerSeat === seat && room.players[otherSeat(seat)]) room.ownerSeat = otherSeat(seat);
    refreshStatus(room);
  }

  /** Does whatever time alone has made due. */
  tick(): DuelAck {
    const { room, now } = this;
    let changed = false;
    for (const seat of SEATS) {
      const ends = seatLostAt(this.rules, room, seat);
      // Also after a match: its player list keeps the names for the one still reading the result.
      if (ends !== null && now >= ends) { this.remove(seat, "disconnect_timeout"); changed = true; }
    }
    const match = room.match;
    if (isRunning(match)) {
      if (match.status === "countdown") {
        if (now >= match.phaseEndsAt) { this.rules.open(match, now); changed = true; }
      } else {
        const due = this.rules.tick(match, now);
        if (due !== null) {
          if (due !== "changed") endMatch(room, match, now, due.endReason, due.winnerSeat);
          changed = true;
        }
      }
    } else if (isOpen(room) && now >= room.expiresAt) {
      room.status = "expired";
      changed = true;
    }
    if (changed) refreshStatus(room);
    return OK;
  }

  recover(): DuelAck {
    const { room, now } = this;
    const match = room.match;
    if (isRunning(match) && now - match.phaseEndsAt > DUEL_RULES.graceMs) endMatch(room, match, now, "cancelled", null);
    for (const player of room.players) {
      if (!player) continue;
      if (player.connected) player.droppedByServer = true;
      player.connected = false;
      player.disconnectedAt = now;
    }
    refreshStatus(room);
    return OK;
  }

  private start(action: { seat: Seat; matchId: string; deal: unknown }): DuelAck {
    const { room, now, rules } = this;
    if (action.seat !== room.ownerSeat) return fail("NOT_OWNER");
    const [a, b] = room.players;
    const guest = room.players[otherSeat(room.ownerSeat)];
    if (!a || !b || !a.connected || !b.connected || isRunning(room.match)) return fail("NOT_READY");
    const agreed = room.match ? a.rematch && b.rematch : guest?.ready === true;
    if (!agreed) return fail("NOT_READY");
    if (rules.validDeal && !rules.validDeal(action.deal)) return fail("INVALID");
    room.match = rules.createMatch(
      {
        matchId: action.matchId,
        status: "countdown",
        players: [{ userId: a.userId, nickname: a.nickname }, { userId: b.userId, nickname: b.nickname }],
        phaseEndsAt: now + DUEL_RULES.countdownMs,
        winnerSeat: null,
        endReason: null,
        forfeitedSeat: null,
        startedAt: now,
        endedAt: null,
      },
      action.deal,
      now,
    );
    refreshStatus(room);
    return OK;
  }

  act(action: Exclude<DuelRoomAction, { type: "tick" | "recover" }>): DuelAck {
    const { room, now } = this;
    if (!isOpen(room)) return fail("ROOM_CLOSED");
    if (action.type === "join") {
      if (seatOf(room, action.userId) !== null) return OK;
      const free = SEATS.find((seat) => !room.players[seat]);
      if (free === undefined || isRunning(room.match)) return fail("ROOM_FULL");
      room.players[free] = newPlayer(action.userId, action.nickname, now);
      const other = room.players[otherSeat(free)];
      // The last match was against someone else, and so was any request to play it again.
      if (room.match && other) other.ready = other.rematch = false;
      room.match = null;
      // Whoever was away, say sending the code, gets a whole grace period from now.
      if (other && !other.connected) other.disconnectedAt = now;
      room.expiresAt = now + DUEL_RULES.roomTtlMs;
      return OK;
    }
    const player = room.players[action.seat];
    if (!player) return fail("NOT_IN_ROOM");
    switch (action.type) {
      case "connect":
        player.connected = true;
        player.disconnectedAt = null;
        delete player.droppedByServer;
        return OK;
      case "disconnect":
        if (player.connected) { player.connected = false; player.disconnectedAt = now; }
        return OK;
      case "leave":
        this.remove(action.seat, "left");
        return OK;
      case "ready":
        player.ready = action.ready;
        if (!isRunning(room.match)) room.expiresAt = now + DUEL_RULES.roomTtlMs;
        refreshStatus(room);
        return OK;
      case "rematch":
        if (!room.match || isRunning(room.match)) return fail("NOT_READY");
        // `ready` is what the other one can see: it is how they learn that a rematch was asked for.
        player.rematch = player.ready = true;
        refreshStatus(room);
        return OK;
      case "start":
        return this.start(action);
      case "act":
        return room.match ? this.rules.act(room.match, action.seat, action.action, now) : fail("WRONG_ROUND");
    }
  }
}

/** The only way a room changes. Returns a new room; `version` rises only when something did change. */
export const applyDuelRoom = <M extends BaseMatch, S extends RoomSettings>(
  rules: DuelGameRules<M, unknown, unknown>,
  before: DuelRoomState<M, S>,
  action: DuelRoomAction,
  now: number,
): { room: DuelRoomState<M, S>; ack: DuelAck; changed: boolean } => {
  const room = JSON.parse(JSON.stringify(before)) as DuelRoomState<M, S>;
  const change = new Change(rules, room, now);
  const ack = action.type === "tick" ? change.tick() : action.type === "recover" ? change.recover() : change.act(action);
  const changed = JSON.stringify(room) !== JSON.stringify(before);
  if (!changed) return { room: before, ack, changed };
  room.version += 1;
  return { room, ack, changed };
};

/** The next moment `tick` has something to do, or null. */
export const nextRoomDeadlineOf = <M extends BaseMatch>(rules: DuelGameRules<M, unknown, unknown>, room: DuelRoomState<M>): number | null => {
  if (!isOpen(room)) return null;
  const match = room.match;
  const times = SEATS.flatMap((seat) => seatLostAt(rules, room, seat) ?? []);
  if (isRunning(match)) times.push(match.status === "countdown" ? match.phaseEndsAt : rules.nextDeadline(match));
  else times.push(room.expiresAt);
  return Math.min(...times);
};
