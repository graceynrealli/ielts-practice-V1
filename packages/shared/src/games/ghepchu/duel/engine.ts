import { isGhepChuSolved, type GhepChuPuzzle } from "../puzzle";
import { hintTarget } from "../rules";
import { GHEPCHU_DUEL_RULES as RULES } from "./config";
import {
  SEATS, isRunning, otherSeat, rightMsOf, duelScoreOf,
  type DuelEndReason, type DuelMatch, type DuelPlayer, type DuelRoom, type DuelSettings, type Seat,
} from "./state";

type Turn = { seat: Seat; actionId: string; matchId: string; roundIndex: number };
export type DuelAction =
  | { type: "join"; userId: string; nickname: string }
  | { type: "connect" | "disconnect" | "leave" | "rematch"; seat: Seat }
  | { type: "ready"; seat: Seat; ready: boolean }
  | { type: "start"; seat: Seat; matchId: string; puzzles: GhepChuPuzzle[] }
  | ({ type: "submit"; letters: string[] } & Turn)
  | ({ type: "hint"; filled: (string | null)[] } & Turn)
  | { type: "tick" }
  /** The server came back up: nobody is connected any more. */
  | { type: "recover" };

export type DuelErrorCode =
  | "ROOM_FULL" | "ROOM_CLOSED" | "NOT_IN_ROOM" | "NOT_OWNER" | "NOT_READY" | "WRONG_ROUND"
  | "ALREADY_SUBMITTED" | "TOO_LATE" | "INCOMPLETE" | "NO_HINTS" | "WORD_LIMIT" | "INVALID";
export type DuelAck = { ok: true } | { ok: false; code: DuelErrorCode };

const OK: DuelAck = { ok: true };
const fail = (code: DuelErrorCode): DuelAck => ({ ok: false, code });

const newPlayer = (userId: string, nickname: string, now: number): DuelPlayer =>
  ({ userId, nickname, ready: false, rematch: false, connected: false, disconnectedAt: now });

export const createDuelRoom = (input: DuelSettings & { roomId: string; code: string; userId: string; nickname: string }, now: number): DuelRoom => ({
  roomId: input.roomId,
  code: input.code,
  settings: { topic: input.topic, size: input.size },
  status: "waiting",
  ownerSeat: 0,
  players: [newPlayer(input.userId, input.nickname, now), null],
  match: null,
  version: 1,
  expiresAt: now + RULES.roomTtlMs,
});

export const seatOf = (room: DuelRoom, userId: string): Seat | null => SEATS.find((seat) => room.players[seat]?.userId === userId) ?? null;

const isOpen = (room: DuelRoom): boolean => room.status !== "closed" && room.status !== "expired";

/** "ready" means the guest is waiting on the owner to start. */
const refreshStatus = (room: DuelRoom): void => {
  if (!isOpen(room)) return;
  if (isRunning(room.match)) room.status = "in_match";
  else if (!room.players[0] && !room.players[1]) room.status = "closed";
  else room.status = room.players[otherSeat(room.ownerSeat)]?.ready && room.players[room.ownerSeat] ? "ready" : "waiting";
};

const endMatch = (room: DuelRoom, match: DuelMatch, now: number, endReason: DuelEndReason, winnerSeat: Seat | null, forfeitedSeat: Seat | null = null): void => {
  match.status = endReason === "cancelled" ? "cancelled" : "completed";
  match.endReason = endReason;
  match.winnerSeat = winnerSeat;
  match.forfeitedSeat = forfeitedSeat;
  match.endedAt = now;
  room.expiresAt = now + RULES.roomTtlMs;
  for (const player of room.players) {
    if (!player) continue;
    player.ready = false;
    player.rematch = false;
  }
};

const finish = (room: DuelRoom, match: DuelMatch, now: number): void => {
  const [a, b] = [duelScoreOf(match, 0), duelScoreOf(match, 1)];
  const [msA, msB] = [rightMsOf(match, 0), rightMsOf(match, 1)];
  const winner: Seat | null = a !== b ? (a > b ? 0 : 1) : msA !== msB ? (msA < msB ? 0 : 1) : null;
  endMatch(room, match, now, "finished", winner);
};

/** A player is gone for good, on purpose or not. */
const remove = (room: DuelRoom, seat: Seat, now: number, why: "left" | "disconnect_timeout"): void => {
  const match = room.match;
  if (isRunning(match)) {
    const stayed = otherSeat(seat);
    const played = match.rounds.some((round) => round.submissions.some((s) => s !== null));
    const nobodysFault = why === "disconnect_timeout" && (room.players[stayed]?.connected !== true || room.players[seat]?.droppedByServer === true);
    if (!played || nobodysFault) endMatch(room, match, now, "cancelled", null);
    else {
      // The word the one who stayed had already answered still counts for them.
      if (match.status === "in_progress" && match.rounds[match.roundIndex]!.submissions[stayed]) match.phase = "reveal";
      endMatch(room, match, now, why, stayed, seat);
    }
  }
  room.players[seat] = null;
  if (room.ownerSeat === seat && room.players[otherSeat(seat)]) room.ownerSeat = otherSeat(seat);
  refreshStatus(room);
};

const openRound = (match: DuelMatch, index: number, now: number): void => {
  match.status = "in_progress";
  match.roundIndex = index;
  match.phase = "open";
  match.openedAt = now;
  match.phaseEndsAt = now + RULES.roundMs;
};

const reveal = (match: DuelMatch, now: number): void => {
  match.phase = "reveal";
  match.phaseEndsAt = now + RULES.revealMs;
};

/**
 * When an absent player loses the seat, or null. Someone waiting alone, before or after a match, keeps it until the room
 * expires: they have usually just left to send the code to a friend.
 */
const graceEnds = (room: DuelRoom, seat: Seat): number | null => {
  const player = room.players[seat];
  if (!player || player.connected || player.disconnectedAt === null) return null;
  const other = room.players[otherSeat(seat)];
  if (!isRunning(room.match) && !other) return null;
  const own = player.disconnectedAt + RULES.graceMs;
  // With both away from a running match, it is only given up once both are overdue.
  if (isRunning(room.match) && other && !other.connected && other.disconnectedAt !== null) return Math.max(own, other.disconnectedAt + RULES.graceMs);
  return own;
};

/** Does whatever time alone has made due. */
const tick = (room: DuelRoom, now: number): boolean => {
  let changed = false;
  for (const seat of SEATS) {
    const ends = graceEnds(room, seat);
    // Also after a match: its player list keeps the names for the one still reading the result.
    if (ends !== null && now >= ends) { remove(room, seat, now, "disconnect_timeout"); changed = true; }
  }
  const match = room.match;
  if (isRunning(match)) {
    if (match.status === "countdown" && now >= match.phaseEndsAt) { openRound(match, 0, now); changed = true; }
    else if (match.phase === "open" && now >= match.phaseEndsAt + RULES.lagMs) { reveal(match, now); changed = true; }
    else if (match.phase === "reveal" && now >= match.phaseEndsAt) {
      if (match.roundIndex + 1 < match.puzzles.length) openRound(match, match.roundIndex + 1, now);
      else finish(room, match, now);
      changed = true;
    }
  } else if (isOpen(room) && now >= room.expiresAt) {
    room.status = "expired";
    changed = true;
  }
  if (changed) refreshStatus(room);
  return changed;
};

const recover = (room: DuelRoom, now: number): DuelAck => {
  const match = room.match;
  if (isRunning(match) && now - match.phaseEndsAt > RULES.graceMs) endMatch(room, match, now, "cancelled", null);
  for (const player of room.players) {
    if (!player) continue;
    if (player.connected) player.droppedByServer = true;
    player.connected = false;
    player.disconnectedAt = now;
  }
  refreshStatus(room);
  return OK;
};

const start = (room: DuelRoom, action: Extract<DuelAction, { type: "start" }>, now: number): DuelAck => {
  if (action.seat !== room.ownerSeat) return fail("NOT_OWNER");
  const [a, b] = room.players;
  const guest = room.players[otherSeat(room.ownerSeat)];
  if (!a || !b || !a.connected || !b.connected || isRunning(room.match)) return fail("NOT_READY");
  const agreed = room.match ? a.rematch && b.rematch : guest?.ready === true;
  if (!agreed) return fail("NOT_READY");
  if (action.puzzles.length === 0) return fail("INVALID");
  room.match = {
    matchId: action.matchId,
    status: "countdown",
    puzzles: action.puzzles,
    players: [{ userId: a.userId, nickname: a.nickname }, { userId: b.userId, nickname: b.nickname }],
    roundIndex: 0,
    phase: "open",
    openedAt: now,
    phaseEndsAt: now + RULES.countdownMs,
    rounds: action.puzzles.map(() => ({ submissions: [null, null], hints: [[], []] })),
    hintsLeft: [RULES.hintsPerMatch, RULES.hintsPerMatch],
    winnerSeat: null,
    endReason: null,
    forfeitedSeat: null,
    startedAt: now,
    endedAt: null,
  };
  refreshStatus(room);
  return OK;
};

const blanksOf = (puzzle: GhepChuPuzzle): number[] => puzzle.slots.flatMap((shown, position) => (shown === null ? [position] : []));

/** The match, when `action` is about its current open word. */
const openTurn = (room: DuelRoom, action: Turn, now: number): DuelMatch | DuelAck => {
  const match = room.match;
  if (!match || match.matchId !== action.matchId || action.roundIndex !== match.roundIndex) return fail("WRONG_ROUND");
  if (match.status !== "in_progress") return fail(match.status === "countdown" ? "WRONG_ROUND" : "TOO_LATE");
  if (match.phase !== "open" || now > match.phaseEndsAt + RULES.lagMs) return fail("TOO_LATE");
  return match;
};

/** The round an earlier action landed in, so a resend gets the same answer even after the word closed. */
const sentBefore = (room: DuelRoom, action: Turn, kind: "submit" | "hint"): boolean => {
  const round = room.match?.matchId === action.matchId ? room.match.rounds[action.roundIndex] : undefined;
  if (!round) return false;
  if (kind === "submit") return round.submissions[action.seat]?.actionId === action.actionId;
  return round.hints[action.seat].some((h) => h.actionId === action.actionId);
};

const submit = (room: DuelRoom, action: Extract<DuelAction, { type: "submit" }>, now: number): DuelAck => {
  if (sentBefore(room, action, "submit")) return OK;
  const match = openTurn(room, action, now);
  if ("ok" in match) return match;
  const round = match.rounds[match.roundIndex]!;
  if (round.submissions[action.seat]) return fail("ALREADY_SUBMITTED");
  const puzzle = match.puzzles[match.roundIndex]!;
  if (action.letters.length !== blanksOf(puzzle).length) return fail("INCOMPLETE");
  round.submissions[action.seat] = { actionId: action.actionId, letters: action.letters, correct: isGhepChuSolved(puzzle, puzzle.word, action.letters), ms: now - match.openedAt };
  // A player who dropped keeps their time on the word, so it closes early only when both have answered.
  if (round.submissions.every((one) => one !== null)) reveal(match, now);
  return OK;
};

const hint = (room: DuelRoom, action: Extract<DuelAction, { type: "hint" }>, now: number): DuelAck => {
  if (sentBefore(room, action, "hint")) return OK;
  if (room.match?.matchId === action.matchId && room.match.rounds[action.roundIndex]?.wastedHints?.[action.seat].includes(action.actionId)) return fail("WORD_LIMIT");
  const match = openTurn(room, action, now);
  if ("ok" in match) return match;
  const round = match.rounds[match.roundIndex]!;
  if (round.submissions[action.seat]) return fail("ALREADY_SUBMITTED");
  const puzzle = match.puzzles[match.roundIndex]!;
  const opened = round.hints[action.seat];
  if (match.hintsLeft[action.seat] < 1) return fail("NO_HINTS");
  if (opened.length >= puzzle.maxHints) return fail("WORD_LIMIT");
  const placed = blanksOf(puzzle).map((position, i) => opened.find((h) => h.position === position)?.letter ?? action.filled[i] ?? null);
  const target = hintTarget(puzzle.word, puzzle.slots, placed);
  if (!target) {
    // Refusing for free would tell the player, at no cost, that at most one of their letters is wrong.
    (round.wastedHints ??= [[], []])[action.seat].push(action.actionId);
    match.hintsLeft[action.seat] -= 1;
    return fail("WORD_LIMIT");
  }
  opened.push({ actionId: action.actionId, ...target });
  match.hintsLeft[action.seat] -= 1;
  return OK;
};

const act = (room: DuelRoom, action: Exclude<DuelAction, { type: "tick" | "recover" }>, now: number): DuelAck => {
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
    room.expiresAt = now + RULES.roomTtlMs;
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
      remove(room, action.seat, now, "left");
      return OK;
    case "ready":
      player.ready = action.ready;
      if (!isRunning(room.match)) room.expiresAt = now + RULES.roomTtlMs;
      refreshStatus(room);
      return OK;
    case "rematch":
      if (!room.match || isRunning(room.match)) return fail("NOT_READY");
      // `ready` is what the other one can see: it is how they learn that a rematch was asked for.
      player.rematch = player.ready = true;
      refreshStatus(room);
      return OK;
    case "start":
      return start(room, action, now);
    case "submit":
      return submit(room, action, now);
    case "hint":
      return hint(room, action, now);
  }
};

/** The only way a room changes. Returns a new room; `version` rises only when something did change. */
export const applyDuel = (before: DuelRoom, action: DuelAction, now: number): { room: DuelRoom; ack: DuelAck; changed: boolean } => {
  const room = JSON.parse(JSON.stringify(before)) as DuelRoom;
  const ack = action.type === "tick" ? (tick(room, now), OK) : action.type === "recover" ? recover(room, now) : act(room, action, now);
  const changed = JSON.stringify(room) !== JSON.stringify(before);
  if (!changed) return { room: before, ack, changed };
  room.version += 1;
  return { room, ack, changed };
};

/** The next moment `tick` has something to do, or null. */
export const nextDeadline = (room: DuelRoom): number | null => {
  if (!isOpen(room)) return null;
  const match = room.match;
  const times = SEATS.flatMap((seat) => graceEnds(room, seat) ?? []);
  if (isRunning(match)) times.push(match.status === "in_progress" && match.phase === "open" ? match.phaseEndsAt + RULES.lagMs : match.phaseEndsAt);
  else times.push(room.expiresAt);
  return Math.min(...times);
};
