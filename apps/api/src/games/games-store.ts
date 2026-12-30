import type { BAN_CHU_GAME, DuelStoredGame, GameKind, GameWord, LastGift } from "@ielts/shared";

/** Every game with rows in `game_rounds`; Bắn chữ has its own endpoints, so it is not a GameKind. */
export type StoredGameKind = GameKind | typeof BAN_CHU_GAME | DuelStoredGame;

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
  xpBonus: number;
  reason: string | null;
  createdAt: Date;
  completedAt: Date | null;
  /** Ghép chữ: what has happened to each word; parsed by the service. */
  state?: unknown;
};

export type NewRound = Pick<RoundRow, "id" | "userId" | "game" | "wordIds" | "seed" | "state">;

/** The day XP is given on: `since` starts the capped day, `bonusDay` names the Vietnam day of the bonus. */
export type XpDay = { since: Date; bonusDay: string };

/** What the learner already has that day. */
export type XpContext = { cappedToday: number; bonusClaimed: boolean };

/** What one ván gives; `settleGameXp` of packages/shared makes it. */
export type XpGrant = { xpAwarded: number; xpBonus: number; bonusInCap: boolean; claimsBonus: boolean };

export type HintWallet = { balance: number; lastGift: LastGift | null };

export type RoundContext = {
  round: RoundRow;
  balance: number;
  /** The review chain this ván belongs to has already paid its review bonus. */
  reviewRewarded: boolean;
} & XpContext;

export type RoundMutation<T> = {
  result: T;
  state: unknown;
  balance?: number;
  learnedWordIds?: readonly string[];
  /** Kept only when higher than what the learner already has. */
  topicStars?: { topic: string; stars: number };
  completion?: RoundCompletion & XpGrant;
};

export type RoundCompletion = {
  wordsDone: number;
  moves: number | null;
  durationMs: number;
  xpEarned: number;
  reason: string | null;
  completedAt: Date;
};

/** A ván the server ran itself (a duel): stored already completed. */
export type FinishedRound = Pick<RoundRow, "id" | "userId" | "game" | "wordIds" | "wordsDone" | "xpEarned" | "reason"> & { durationMs: number; completedAt: Date };

export type GamesStore = {
  /**
   * One transaction: stores the ván once, `grant` deciding the XP from what was given that day.
   * A later call with the same id changes nothing. `xpToday` is what counts toward the cap.
   */
  recordFinished(row: FinishedRound, day: XpDay, grant: (context: XpContext) => XpGrant): Promise<{ xpAwarded: number; xpBonus: number; xpToday: number }>;
  hasBonusOn(userId: string, bonusDay: string): Promise<boolean>;
  markLearned(userId: string, wordIds: readonly string[]): Promise<void>;
  /** Only `published` words. */
  listPublishedWords(): Promise<GameWord[]>;
  getWordsByIds(ids: readonly string[]): Promise<GameWord[]>;
  /** Oldest first. */
  recentWordIds(userId: string, limit: number): Promise<string[]>;
  markSeen(userId: string, wordIds: readonly string[], at: Date): Promise<void>;
  createRound(row: NewRound): Promise<void>;
  getRound(userId: string, roundId: string): Promise<RoundRow | null>;
  /**
   * One transaction: the first call completes the round, reads what was already given that day,
   * lets `grant` decide the XP, and stores it. A later call returns the stored row unchanged.
   */
  completeRound(userId: string, roundId: string, completion: RoundCompletion, day: XpDay, grant: (context: XpContext) => XpGrant): Promise<{ round: RoundRow; xpToday: number } | null>;
  /** A new learner's wallet holds the starting hints. */
  hintWallet(userId: string): Promise<HintWallet>;
  /**
   * One transaction, one request per learner at a time: `change` sees the ván and the wallet and returns what to store.
   * When it throws, nothing is stored. Null when the ván is not this learner's.
   */
  mutateRound<T>(userId: string, roundId: string, day: XpDay, change: (context: RoundContext) => RoundMutation<T>): Promise<{ result: T; xpToday: number } | null>;
  /** One transaction: `claim` gets the wallet and returns the new one, or null to refuse. */
  claimGift(userId: string, claim: (wallet: HintWallet) => HintWallet | null): Promise<HintWallet | null>;
  topicStars(userId: string): Promise<Record<string, number>>;
  learnedWordIds(userId: string): Promise<string[]>;
};

export const GAMES_STORE = Symbol("GAMES_STORE");
