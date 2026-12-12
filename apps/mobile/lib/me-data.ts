import {
  DIFFICULTY_LABEL,
  VN_TZ_OFFSET_MINUTES,
  HISTORY_LIMIT,
  computeStreak,
  guestAttemptsToSummaries,
  guestTotalXp,
  guestXpByDifficulty,
  type ApiClient,
  type AttemptSummary,
  type DataSource,
  type ProgressEntry,
  type XpValues,
} from "@ielts/shared";
import { guestEntries, readGuest } from "./local-store";
import type { KeyValueStore } from "./storage";

export type MeApi = Pick<ApiClient, "getProgress" | "getAttempts" | "getStats">;

/** Signed in reads the account (API); a guest reads this device. */
export const loadProgress = async (source: DataSource, store: KeyValueStore, api: MeApi): Promise<ProgressEntry[]> =>
  source === "server" ? api.getProgress() : guestEntries(await readGuest(store));

/** Newest-first ordering and the 20-row limit are applied later by buildHistory. */
export const loadAttempts = async (source: DataSource, store: KeyValueStore, api: MeApi): Promise<AttemptSummary[]> =>
  source === "server"
    ? api.getAttempts({ limit: HISTORY_LIMIT })
    : guestAttemptsToSummaries((await readGuest(store)).attempts);

/** AC8: server stats for an account, the same function over local attempts for a guest. */
export const loadStreakDays = async (source: DataSource, store: KeyValueStore, api: MeApi, now: Date): Promise<number> => {
  if (source === "server") return (await api.getStats({ tzOffsetMinutes: VN_TZ_OFFSET_MINUTES })).currentStreakDays;
  const { attempts } = await readGuest(store);
  return computeStreak(attempts.map((a) => a.createdAt), now, VN_TZ_OFFSET_MINUTES).currentStreakDays;
};

export const STATUS_LABELS = { not_started: "Chưa học", in_progress: "Đang học", completed: "Hoàn thành" } as const;
export type LessonStatus = keyof typeof STATUS_LABELS;

export const statusOf = (entry: ProgressEntry | undefined): LessonStatus => entry?.status ?? "not_started";

export const progressById = (progress: readonly ProgressEntry[]): Map<string, ProgressEntry> =>
  new Map(progress.map((p) => [p.lessonId, p]));

/** "Cao nhất: 85%" only for a completed lesson that has a score. */
export const bestScoreLabel = (entry: ProgressEntry | undefined): string | null =>
  entry?.status === "completed" && entry.score !== null ? `Cao nhất: ${entry.score}%` : null;

/** Small badge for the highest difficulty passed ("Mức Khó"); null when none (or an old completion with no level, Q3). */
export const highestBadge = (entry: ProgressEntry | undefined): string | null =>
  entry?.highestDifficulty ? `Mức ${DIFFICULTY_LABEL[entry.highestDifficulty]}` : null;

/** Lesson link in the shape expo-router wants, from the "/lessons/<slug>" href made by buildHistory. */
export const slugFromHref = (href: string): string => href.replace(/^\/lessons\//, "");

export interface XpSummary {
  total: number;
  /** XP received per difficulty. */
  byDifficulty: XpValues;
}

/** Last XP total the account showed, kept so the header chip still has a number offline (spec section 7). */
export const XP_CACHE_KEY = "ielts-xp-last-v1";

const readXpCache = async (store: KeyValueStore): Promise<XpSummary | null> => {
  try {
    const raw = await store.getItem(XP_CACHE_KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    const o = v as { total?: unknown; byDifficulty?: Partial<Record<keyof XpValues, unknown>> };
    const n = (x: unknown): number => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
    return { total: n(o.total), byDifficulty: { easy: n(o.byDifficulty?.easy), medium: n(o.byDifficulty?.medium), hard: n(o.byDifficulty?.hard) } };
  } catch {
    return null;
  }
};

/**
 * AC43, AC44, AC47: an account reads `/me/stats` (and remembers the answer); when that fails it shows the last
 * remembered total, and only throws when there is none. A guest reads the XP kept on this device.
 */
export const loadXp = async (source: DataSource, store: KeyValueStore, api: MeApi): Promise<XpSummary> => {
  if (source === "local") {
    const { levels } = await readGuest(store);
    return { total: guestTotalXp(levels ?? []), byDifficulty: guestXpByDifficulty(levels ?? []) };
  }
  try {
    const stats = await api.getStats({ tzOffsetMinutes: VN_TZ_OFFSET_MINUTES });
    const summary: XpSummary = { total: stats.totalXp ?? 0, byDifficulty: stats.xpByDifficulty ?? { easy: 0, medium: 0, hard: 0 } };
    try {
      await store.setItem(XP_CACHE_KEY, JSON.stringify(summary));
    } catch {
      // Not remembered.
    }
    return summary;
  } catch (error) {
    const cached = await readXpCache(store);
    if (cached) return cached;
    throw error;
  }
};
