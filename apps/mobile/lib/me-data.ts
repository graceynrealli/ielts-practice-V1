import {
  VN_TZ_OFFSET_MINUTES,
  HISTORY_LIMIT,
  computeStreak,
  guestAttemptsToSummaries,
  type ApiClient,
  type AttemptSummary,
  type DataSource,
  type ProgressEntry,
} from "@ielts/shared";
import { readGuest } from "./local-store";
import type { KeyValueStore } from "./storage";

export type MeApi = Pick<ApiClient, "getProgress" | "getAttempts" | "getStats">;

/** Signed in reads the account (API); a guest reads this device. */
export const loadProgress = async (source: DataSource, store: KeyValueStore, api: MeApi): Promise<ProgressEntry[]> =>
  source === "server" ? api.getProgress() : (await readGuest(store)).progress;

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

/** Lesson link in the shape expo-router wants, from the "/lessons/<slug>" href made by buildHistory. */
export const slugFromHref = (href: string): string => href.replace(/^\/lessons\//, "");
