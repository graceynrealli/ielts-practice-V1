import type { DuelGame } from "./config";

/** Everything here is plain JSON: the server stores it between actions. Times are epoch milliseconds. */
export type Seat = 0 | 1;
export const SEATS: readonly Seat[] = [0, 1];
export const otherSeat = (seat: Seat): Seat => (seat === 0 ? 1 : 0);

export type DuelRoomStatus = "waiting" | "ready" | "in_match" | "closed" | "expired";
export type DuelMatchStatus = "countdown" | "in_progress" | "completed" | "cancelled";
export type DuelEndReason = "finished" | "left" | "disconnect_timeout" | "cancelled";

/** `size` is Ghép chữ's number of words. */
export type RoomSettings = { topic: string | null; size?: number };

export type DuelPlayer = {
  userId: string; nickname: string; ready: boolean; rematch: boolean; connected: boolean; disconnectedAt: number | null;
  /** Gone because the server restarted, and not yet back: missing the grace period then costs nothing. */
  droppedByServer?: boolean;
};

/** What the frame needs from a match of any game. */
export type BaseMatch = {
  matchId: string;
  status: DuelMatchStatus;
  /** Who played, kept after a player leaves the room. */
  players: [{ userId: string; nickname: string }, { userId: string; nickname: string }];
  /** When the current wait ends: the countdown, then whatever the game is waiting for. */
  phaseEndsAt: number;
  winnerSeat: Seat | null;
  endReason: DuelEndReason | null;
  /** Who walked out or stayed away: earns nothing. */
  forfeitedSeat: Seat | null;
  startedAt: number;
  endedAt: number | null;
};

export type DuelRoomState<M extends BaseMatch = BaseMatch, S extends RoomSettings = RoomSettings> = {
  /** Set when the room is created and never changed. Rooms stored before there were several games have none. */
  game?: DuelGame;
  roomId: string;
  code: string;
  settings: S;
  status: DuelRoomStatus;
  ownerSeat: Seat;
  players: [DuelPlayer | null, DuelPlayer | null];
  match: M | null;
  version: number;
  /** When a room that is not playing closes itself. */
  expiresAt: number;
};

export const gameOf = (room: { game?: DuelGame }): DuelGame => room.game ?? "ghepchu";

export const isRunning = <M extends BaseMatch>(match: M | null): match is M => match !== null && (match.status === "countdown" || match.status === "in_progress");
