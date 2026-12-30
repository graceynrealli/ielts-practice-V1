import type { Difficulty, LevelState, ProgressStatus, XpValues } from "@ielts/shared";

export type UserRecord = { id: string; googleSub: string; email: string; name: string };

export type PasswordCredentialRecord = {
  userId: string;
  username: string;
  passwordHash: string;
  failedCount: number;
  lockedUntil: Date | null;
};

export type ProgressRecord = {
  lessonId: string;
  status: ProgressStatus;
  score: number | null;
  updatedAt: Date;
  /** Highest difficulty passed; only goes up; null for lessons completed before FEAT-014. */
  highestDifficulty: Difficulty | null;
  /** Difficulties with a full result, easy to hard; a missing difficulty means "Chưa làm". */
  levels: LevelState[];
};

export type AttemptRecord = {
  id: string;
  lessonId: string;
  score: number;
  createdAt: Date;
  /** null for attempts recorded before FEAT-014 or by old clients. */
  difficulty: Difficulty | null;
  xpAwarded: number;
};
export type ListAttemptsOptions = { limit: number; lessonId?: string };
export type UserCounts = { attemptsCount: number; completedLessons: number };

/** XP table as stored: a single row with an optimistic-lock version. */
export type XpConfigRecord = XpValues & { rowVersion: number; updatedBy: string | null; updatedAt: Date };

/** `totalXp` is lesson and course XP by difficulty plus `gameXp`. */
export type XpTotals = { totalXp: number; gameXp: number; xpByDifficulty: XpValues };

export type RecordAttemptInput = {
  userId: string;
  lessonId: string;
  answers: Record<string, unknown>;
  score: number;
  clientAttemptId?: string;
  /** Absent = an old client: the attempt is stored as before, no level is touched, no XP. */
  difficulty?: Difficulty;
  /** `retry` never changes a level and never gives XP; absent means `full`. */
  mode?: "full" | "retry";
  /** Already decided by the server (never the client's word alone). Only read when `difficulty` is set. */
  passed: boolean;
  /** false when the published lesson has no exercise at `difficulty` any more: stored, but no level change, XP 0. */
  levelExists: boolean;
};

export type AttemptCreatedRecord = { id: string; xpAwarded: number; firstPass: boolean; totalXp: number };

export type LevelEntry = { difficulty: Difficulty; status: "attempted" | "passed"; score?: number };

export type ProgressExtras = {
  /** Difficulty just passed; counts only with status `completed`. */
  difficulty?: Difficulty;
  /** Guest merge: per-difficulty results. */
  levels?: readonly LevelEntry[];
  /** Difficulties the published lesson really has; anything else is ignored. */
  availableDifficulties: readonly Difficulty[];
};

/** What can be passed once in a course lesson (FEAT-031). */
export type CoursePass = { lessonId: string; mode: CourseMode; passedAt: Date };
export type CourseMode = "cards" | Difficulty;

export type ProgressPutRecord = ProgressRecord & { xpAwarded: number };

export type Store = {
  upsertUserByGoogle(googleSub: string, email: string, name: string): Promise<UserRecord>;
  findUser(id: string): Promise<UserRecord | null>;
  /** One cheap query that wakes a sleeping database. Returns nothing: the result must never reach a client. */
  ping(): Promise<void>;
  findPasswordCredential(username: string): Promise<PasswordCredentialRecord | null>;
  /** Creates or replaces the credential of `userId`; a new hash clears any lock and failure count. */
  savePasswordCredential(userId: string, username: string, passwordHash: string): Promise<void>;
  /** Adds one failure and returns the new count; sets `lockedUntil` when the caller says so. */
  addPasswordFailure(username: string, lockedUntil: (failedCount: number) => Date | null): Promise<void>;
  clearPasswordFailures(username: string): Promise<void>;
  saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  /** Marks the token revoked and returns its user id, or null if unknown, revoked or expired. */
  consumeRefreshToken(tokenHash: string, now: Date): Promise<string | null>;
  /** Marks the token revoked if it exists and is not revoked yet. Unknown tokens are a no-op. */
  revokeRefreshToken(tokenHash: string, now: Date): Promise<void>;
  listProgress(userId: string): Promise<ProgressRecord[]>;
  /**
   * Progress only moves up: completed is kept, score = max(old, new), null new score keeps the old one,
   * highest difficulty never goes down. `extras.levels` can pass levels (guest merge): each (lesson,
   * difficulty) pair gives XP once, at the current config, so repeating the call changes nothing.
   */
  upsertProgress(
    userId: string,
    lessonId: string,
    status: ProgressStatus,
    score: number | null,
    extras?: ProgressExtras,
  ): Promise<ProgressPutRecord>;
  /**
   * One transaction. Same (userId, clientAttemptId) returns the attempt stored the first time (same XP,
   * no new award). A full pass of a (lesson, difficulty) pair that is not passed yet awards the XP of
   * that difficulty, read from the config in the same transaction; two concurrent requests award once.
   */
  recordAttempt(input: RecordAttemptInput): Promise<AttemptCreatedRecord>;
  /** Only the caller's attempts (no answers), newest first. */
  listAttempts(userId: string, options: ListAttemptsOptions): Promise<AttemptRecord[]>;
  /** Creation times of all the caller's attempts (for streaks). */
  listAttemptDates(userId: string): Promise<Date[]>;
  countUserActivity(userId: string): Promise<UserCounts>;
  /** Sum of the XP kept in `level_progress`, in total and per difficulty. */
  xpTotals(userId: string): Promise<XpTotals>;
  getXpConfig(): Promise<XpConfigRecord>;
  listCourseProgress(userId: string): Promise<CoursePass[]>;
  /**
   * Records the pass and gives its XP, once per (user, lesson, mode): the cards give the easy XP, a quiz the
   * XP of its difficulty. A repeat changes nothing and gives 0.
   */
  awardCourse(userId: string, lessonId: string, mode: CourseMode): Promise<{ xpAwarded: number; totalXp: number }>;
};

export const STORE = Symbol("STORE");
