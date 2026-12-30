import { randomUUID } from "node:crypto";
import { DEFAULT_XP_CONFIG, DIFFICULTIES, difficultySchema, highestOf, xpFor, type Difficulty, type ProgressStatus, type XpValues } from "@ielts/shared";
import { highestCandidate, normalizeLevelEntries } from "./levels";
import type {
  PasswordCredentialRecord,
  AttemptCreatedRecord,
  AttemptRecord,
  CourseMode,
  CoursePass,
  ListAttemptsOptions,
  ProgressExtras,
  ProgressPutRecord,
  ProgressRecord,
  RecordAttemptInput,
  Store,
  UserCounts,
  UserRecord,
  XpConfigRecord,
  XpTotals,
} from "./store";

type TokenRow = { userId: string; expiresAt: Date; revoked: boolean };
type StoredAttempt = {
  id: string;
  userId: string;
  lessonId: string;
  score: number;
  createdAt: Date;
  clientAttemptId?: string;
  difficulty: Difficulty | null;
  mode: "full" | "retry" | null;
  passed: boolean | null;
  xpAwarded: number;
  firstPass: boolean;
};
type StoredLevel = { status: "attempted" | "passed"; bestScore: number | null; xpAwarded: number };
type StoredProgress = { lessonId: string; status: ProgressStatus; score: number | null; updatedAt: Date; highestDifficulty: Difficulty | null };

/** In-memory Store for tests and local experiments. */
export class MemoryStore implements Store {
  readonly users = new Map<string, UserRecord>();
  readonly attempts: StoredAttempt[] = [];
  /** The single XP config row; MemoryCmsStore edits this same object when it is built with this store. */
  xpConfig: XpConfigRecord = { ...DEFAULT_XP_CONFIG, rowVersion: 0, updatedBy: null, updatedAt: new Date() };
  /** The database sums `game_rounds`; here the games live in their own store, so a test wires it in. */
  gameXpOf: (userId: string) => number = () => 0;
  private readonly tokens = new Map<string, TokenRow>();
  private readonly progress = new Map<string, StoredProgress>();
  /** Key `userId:lessonId:difficulty`. */
  private readonly levels = new Map<string, StoredLevel>();
  private readonly course = new Map<string, CoursePass & { userId: string; xpAwarded: number }>();

  async upsertUserByGoogle(googleSub: string, email: string, name: string): Promise<UserRecord> {
    const existing = [...this.users.values()].find((u) => u.googleSub === googleSub);
    const user = { id: existing?.id ?? randomUUID(), googleSub, email, name };
    this.users.set(user.id, user);
    return user;
  }

  private readonly credentials = new Map<string, PasswordCredentialRecord>();

  async findPasswordCredential(username: string): Promise<PasswordCredentialRecord | null> {
    const row = this.credentials.get(username);
    return row ? { ...row } : null;
  }

  async savePasswordCredential(userId: string, username: string, passwordHash: string): Promise<void> {
    for (const [name, row] of this.credentials) if (row.userId === userId) this.credentials.delete(name);
    this.credentials.set(username, { userId, username, passwordHash, failedCount: 0, lockedUntil: null });
  }

  async addPasswordFailure(username: string, lockedUntil: (failedCount: number) => Date | null): Promise<void> {
    const row = this.credentials.get(username);
    if (!row) return;
    row.failedCount += 1;
    const until = lockedUntil(row.failedCount);
    if (until) row.lockedUntil = until;
  }

  async clearPasswordFailures(username: string): Promise<void> {
    const row = this.credentials.get(username);
    if (row) Object.assign(row, { failedCount: 0, lockedUntil: null });
  }

  async ping(): Promise<void> {}

  async findUser(id: string): Promise<UserRecord | null> {
    return this.users.get(id) ?? null;
  }

  async saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    this.tokens.set(tokenHash, { userId, expiresAt, revoked: false });
  }

  async consumeRefreshToken(tokenHash: string, now: Date): Promise<string | null> {
    const row = this.tokens.get(tokenHash);
    if (!row || row.revoked || row.expiresAt <= now) return null;
    row.revoked = true;
    return row.userId;
  }

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    const row = this.tokens.get(tokenHash);
    if (row) row.revoked = true;
  }

  private levelsOf(userId: string, lessonId: string): ProgressRecord["levels"] {
    return DIFFICULTIES.flatMap((difficulty) => {
      const level = this.levels.get(`${userId}:${lessonId}:${difficulty}`);
      return level ? [{ difficulty, status: level.status, bestScore: level.bestScore }] : [];
    });
  }

  private toRecord(userId: string, row: StoredProgress): ProgressRecord {
    return { ...row, levels: this.levelsOf(userId, row.lessonId) };
  }

  async listProgress(userId: string): Promise<ProgressRecord[]> {
    return [...this.progress.entries()].filter(([key]) => key.startsWith(`${userId}:`)).map(([, v]) => this.toRecord(userId, v));
  }

  /** Same rules as the SQL gate in PrismaStore; there is no await inside, so it cannot interleave. */
  private applyLevel(userId: string, lessonId: string, difficulty: Difficulty, score: number | null, passed: boolean, config: XpValues): { xp: number; firstPass: boolean } {
    const key = `${userId}:${lessonId}:${difficulty}`;
    const old = this.levels.get(key);
    const bestScore = old?.bestScore == null ? score : score == null ? old.bestScore : Math.max(old.bestScore, score);
    if (old?.status === "passed") {
      this.levels.set(key, { ...old, bestScore });
      return { xp: 0, firstPass: false };
    }
    if (!passed) {
      this.levels.set(key, { status: "attempted", bestScore, xpAwarded: 0 });
      return { xp: 0, firstPass: false };
    }
    const xp = xpFor(config, difficulty);
    this.levels.set(key, { status: "passed", bestScore, xpAwarded: xp });
    return { xp, firstPass: true };
  }

  async upsertProgress(
    userId: string,
    lessonId: string,
    status: ProgressStatus,
    score: number | null,
    extras?: ProgressExtras,
  ): Promise<ProgressPutRecord> {
    const old = this.progress.get(`${userId}:${lessonId}`);
    const merged: ProgressStatus = old?.status === "completed" || status === "completed" ? "completed" : "in_progress";
    const mergedScore = old?.score == null ? score : score == null ? old.score : Math.max(old.score, score);
    const entries = normalizeLevelEntries(extras?.levels, extras?.availableDifficulties ?? []);
    let xpAwarded = 0;
    for (const entry of entries) {
      if (entry.status === "passed") {
        xpAwarded += this.applyLevel(userId, lessonId, entry.difficulty, entry.score ?? null, true, this.xpConfig).xp;
      } else if (!this.levels.has(`${userId}:${lessonId}:${entry.difficulty}`)) {
        this.applyLevel(userId, lessonId, entry.difficulty, entry.score ?? null, false, this.xpConfig);
      }
    }
    const highestDifficulty = highestOf(old?.highestDifficulty, highestCandidate(status, extras, entries));
    const record: StoredProgress = { lessonId, status: merged, score: mergedScore, updatedAt: new Date(), highestDifficulty };
    this.progress.set(`${userId}:${lessonId}`, record);
    return { ...this.toRecord(userId, record), xpAwarded };
  }

  async recordAttempt(input: RecordAttemptInput): Promise<AttemptCreatedRecord> {
    const { userId, lessonId, score, clientAttemptId, difficulty } = input;
    if (clientAttemptId) {
      const existing = this.attempts.find((a) => a.userId === userId && a.clientAttemptId === clientAttemptId);
      if (existing) return { id: existing.id, xpAwarded: existing.xpAwarded, firstPass: existing.firstPass, totalXp: (await this.xpTotals(userId)).totalXp };
    }
    const mode = input.mode ?? null;
    let xpAwarded = 0;
    let firstPass = false;
    if (difficulty && input.levelExists && mode !== "retry") {
      ({ xp: xpAwarded, firstPass } = this.applyLevel(userId, lessonId, difficulty, score, input.passed, this.xpConfig));
    }
    const id = randomUUID();
    this.attempts.push({
      id, userId, lessonId, score, createdAt: new Date(), clientAttemptId, difficulty: difficulty ?? null, mode,
      passed: difficulty ? input.passed : null, xpAwarded, firstPass,
    });
    return { id, xpAwarded, firstPass, totalXp: (await this.xpTotals(userId)).totalXp };
  }

  async listAttempts(userId: string, { limit, lessonId }: ListAttemptsOptions): Promise<AttemptRecord[]> {
    return this.attempts
      .map((a, index) => ({ a, index }))
      .filter(({ a }) => a.userId === userId && (lessonId === undefined || a.lessonId === lessonId))
      .sort((x, y) => y.a.createdAt.getTime() - x.a.createdAt.getTime() || y.index - x.index)
      .slice(0, limit)
      .map(({ a }) => ({ id: a.id, lessonId: a.lessonId, score: a.score, createdAt: a.createdAt, difficulty: a.difficulty, xpAwarded: a.xpAwarded }));
  }

  async listAttemptDates(userId: string): Promise<Date[]> {
    return this.attempts.filter((a) => a.userId === userId).map((a) => a.createdAt);
  }

  async xpTotals(userId: string): Promise<XpTotals> {
    const xpByDifficulty: XpValues = { easy: 0, medium: 0, hard: 0 };
    for (const difficulty of DIFFICULTIES) {
      for (const [key, level] of this.levels) {
        if (key.startsWith(`${userId}:`) && difficultySchema.parse(key.split(":").pop()) === difficulty) xpByDifficulty[difficulty] += level.xpAwarded;
      }
    }
    for (const row of this.course.values()) {
      if (row.userId === userId) xpByDifficulty[row.mode === "cards" ? "easy" : row.mode] += row.xpAwarded;
    }
    const gameXp = this.gameXpOf(userId);
    return { totalXp: xpByDifficulty.easy + xpByDifficulty.medium + xpByDifficulty.hard + gameXp, gameXp, xpByDifficulty };
  }

  async listCourseProgress(userId: string): Promise<CoursePass[]> {
    return [...this.course.values()].filter((r) => r.userId === userId).map(({ lessonId, mode, passedAt }) => ({ lessonId, mode, passedAt }));
  }

  async awardCourse(userId: string, lessonId: string, mode: CourseMode): Promise<{ xpAwarded: number; totalXp: number }> {
    const key = `${userId}:${lessonId}:${mode}`;
    const xpAwarded = this.course.has(key) ? 0 : this.xpConfig[mode === "cards" ? "easy" : mode];
    if (!this.course.has(key)) this.course.set(key, { userId, lessonId, mode, xpAwarded, passedAt: new Date() });
    return { xpAwarded, totalXp: (await this.xpTotals(userId)).totalXp };
  }

  async getXpConfig(): Promise<XpConfigRecord> {
    return { ...this.xpConfig };
  }

  async countUserActivity(userId: string): Promise<UserCounts> {
    const completed = [...this.progress.entries()].filter(([key, v]) => key.startsWith(`${userId}:`) && v.status === "completed");
    return { attemptsCount: this.attempts.filter((a) => a.userId === userId).length, completedLessons: completed.length };
  }
}

