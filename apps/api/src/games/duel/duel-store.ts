import type { DuelGame, DuelRoomState } from "@ielts/shared";

export type DuelMatchRecord = {
  matchId: string;
  game: DuelGame;
  roomId: string;
  players: [string, string];
  winnerSeat: number | null;
  endReason: string;
  words: { wordId: string; correct: boolean[] }[];
  startedAt: Date;
  endedAt: Date;
};

export type DuelReportRecord = { reporterId: string; reportedId: string; matchId: string; reason: string | null };

export type DuelStore = {
  /** False when the code is already used by an open room. */
  createRoom(room: DuelRoomState): Promise<boolean>;
  getRoom(roomId: string): Promise<DuelRoomState | null>;
  /** Only a room that is neither closed nor expired. */
  findRoomByCode(code: string): Promise<DuelRoomState | null>;
  /** The open room this player sits in, if any. */
  roomOf(userId: string): Promise<DuelRoomState | null>;
  openRoomIds(): Promise<string[]>;
  /** One transaction, one change per room at a time. When `change` throws, nothing is stored. Null: no such room. */
  mutateRoom<T>(roomId: string, change: (room: DuelRoomState) => { room: DuelRoomState; result: T }): Promise<{ room: DuelRoomState; result: T } | null>;
  /** The stored nickname, or `candidate` kept as the new one. */
  nickname(userId: string, candidate: string): Promise<string>;
  block(blockerId: string, blockedId: string): Promise<void>;
  /** True when either has blocked the other. */
  isBlocked(a: string, b: string): Promise<boolean>;
  report(report: DuelReportRecord): Promise<void>;
  saveMatch(match: DuelMatchRecord): Promise<void>;
  matchPlayers(matchId: string): Promise<[string, string] | null>;
};

export const DUEL_STORE = Symbol("DUEL_STORE");
