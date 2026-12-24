import type { BAN_CHU_GAME, GameKind, GameWord } from "@ielts/shared";

/** Every game with rows in `game_rounds`; Bắn chữ has its own endpoints, so it is not a GameKind. */
export type StoredGameKind = GameKind | typeof BAN_CHU_GAME;

export type RoundRow = {
  id: string;
  userId: string;
  game: StoredGameKind;
  wordIds: string[];
  seed: number;
  status: "started" | "completed";
  wordsDone: number;
  xpEarned: number;
  xpAwarded: number;
  reason: string | null;
  createdAt: Date;
  completedAt: Date | null;
};

export type RoundCompletion = {
  wordsDone: number;
  moves: number | null;
  durationMs: number;
  xpEarned: number;
  reason: string | null;
  completedAt: Date;
};

export type GamesStore = {
  /** Only `published` words. */
  listPublishedWords(): Promise<GameWord[]>;
  getWordsByIds(ids: readonly string[]): Promise<GameWord[]>;
  /** Oldest first. */
  recentWordIds(userId: string, limit: number): Promise<string[]>;
  markSeen(userId: string, wordIds: readonly string[], at: Date): Promise<void>;
  createRound(row: Omit<RoundRow, "status" | "wordsDone" | "xpEarned" | "xpAwarded" | "reason" | "createdAt" | "completedAt">): Promise<void>;
  getRound(userId: string, roundId: string): Promise<RoundRow | null>;
  /**
   * One transaction: the first call completes the round, reads the XP already given today from `since`,
   * lets `award` decide how much is granted, and stores it. A later call returns the stored row unchanged.
   */
  completeRound(userId: string, roundId: string, completion: RoundCompletion, since: Date, award: (xpToday: number) => number): Promise<{ round: RoundRow; xpToday: number } | null>;
};

export const GAMES_STORE = Symbol("GAMES_STORE");
