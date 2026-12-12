import type { AttemptSummary, Roadmap } from "./api";
import type { Difficulty } from "./difficulty";
import type { GuestAttempt } from "./merge";

/** All learner-facing times are shown in Vietnam time (UTC+7, no daylight saving). */
export const VN_TIME_ZONE = "Asia/Ho_Chi_Minh";
export const VN_TZ_OFFSET_MINUTES = 420;
export const HISTORY_LIMIT = 20;

interface VnParts {
  year: number;
  month: number;
  day: number;
  hour: string;
  minute: string;
}

/** Fixed UTC+7 arithmetic instead of Intl time zones: works on every JS engine (Hermes included). */
const vnParts = (date: Date): VnParts => {
  const shifted = new Date(date.getTime() + VN_TZ_OFFSET_MINUTES * 60_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: String(shifted.getUTCHours()).padStart(2, "0"),
    minute: String(shifted.getUTCMinutes()).padStart(2, "0"),
  };
};

const dayNumber = (p: VnParts): number => Math.floor(Date.UTC(p.year, p.month - 1, p.day) / 86_400_000);

/** "hôm nay, 08:05", "hôm qua, 20:15", otherwise "03/12, 20:15". Invalid input gives an empty string. */
export const formatWhen = (iso: string, now: Date): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const p = vnParts(date);
  const time = `${p.hour}:${p.minute}`;
  const diff = dayNumber(vnParts(now)) - dayNumber(p);
  if (diff === 0) return `hôm nay, ${time}`;
  if (diff === 1) return `hôm qua, ${time}`;
  return `${String(p.day).padStart(2, "0")}/${String(p.month).padStart(2, "0")}, ${time}`;
};

export type DataSource = "server" | "local";

/** Signed in (or last known to be, when offline) reads the account; a guest reads this device. */
export const chooseSource = (signedIn: boolean): DataSource => (signedIn ? "server" : "local");

/** Guest attempts have no server id; the client id is stable and unique. */
export const guestAttemptsToSummaries = (attempts: readonly GuestAttempt[]): AttemptSummary[] =>
  attempts.map((a) => ({
    id: a.clientAttemptId,
    lessonId: a.lessonId,
    score: a.score,
    createdAt: a.createdAt,
    difficulty: a.difficulty ?? null,
    xpAwarded: a.xpAwarded ?? 0,
  }));

export interface HistoryItem {
  id: string;
  title: string;
  /** null when the lesson is not in the roadmap being viewed: shown without a link. */
  href: string | null;
  score: number;
  when: string;
  difficulty: Difficulty | null;
  xpAwarded: number;
}

/** AC4: newest first, at most `limit` rows, title and link looked up in the roadmap. */
export const buildHistory = (
  attempts: readonly AttemptSummary[],
  roadmap: Roadmap,
  now: Date,
  limit: number = HISTORY_LIMIT,
): HistoryItem[] => {
  const lessons = new Map(roadmap.levels.flatMap((lv) => lv.lessons).map((l) => [l.id, l]));
  const time = (a: AttemptSummary): number => {
    const t = Date.parse(a.createdAt);
    return Number.isNaN(t) ? 0 : t;
  };
  return [...attempts]
    .sort((a, b) => time(b) - time(a))
    .slice(0, limit)
    .map((a) => {
      const lesson = lessons.get(a.lessonId);
      return {
        id: a.id,
        title: lesson?.title ?? "Bài đã làm",
        href: lesson ? `/lessons/${lesson.slug}` : null,
        score: a.score,
        when: formatWhen(a.createdAt, now),
        difficulty: a.difficulty ?? null,
        xpAwarded: a.xpAwarded ?? 0,
      };
    });
};

export const levelProgressLabel = (completed: number, total: number): string =>
  total === 0 ? "Đang soạn" : `${completed}/${total}`;

/** AC8: "3 ngày liên tiếp"; null (hide the block) when there is no streak. */
export const streakLabel = (days: number): string | null => (days > 0 ? `${days} ngày liên tiếp` : null);
