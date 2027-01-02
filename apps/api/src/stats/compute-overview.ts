import { WEAK_LESSON_LIMIT, WEAK_MIN_ATTEMPTS, computeStreak, type Overview, type OverviewExerciseType, type OverviewLearner, type OverviewQuery } from "@ielts/shared";
import type { StatsData } from "./stats-store";

const VN_OFFSET_MS = 420 * 60_000;
const DAY_MS = 86_400_000;
const DAILY_MAX_DAYS = 30;

export type LessonInfo = { title: string; exerciseTypes: readonly OverviewExerciseType[] };
export type LessonLookup = (lessonId: string) => LessonInfo | undefined;

const dayIndex = (date: Date): number => Math.floor((date.getTime() + VN_OFFSET_MS) / DAY_MS);
const dayLabel = (index: number): string => new Date(index * DAY_MS).toISOString().slice(0, 10);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** First day index of the range; null for "all". The range includes today, in Vietnam time. */
export const rangeStartDay = (range: OverviewQuery["range"], now: Date): number | null => {
  if (range === "all") return null;
  return dayIndex(now) - (range === "7d" ? 6 : 29);
};

/** Instant the range starts at, for narrowing database reads; null for "all". */
export const rangeStartInstant = (range: OverviewQuery["range"], now: Date): Date | null => {
  const day = rangeStartDay(range, now);
  return day === null ? null : new Date(day * DAY_MS - VN_OFFSET_MS);
};

const emptyLevels = () => (["easy", "medium", "hard"] as const).map((difficulty) => ({ difficulty, passed: 0 }));

const buildLearners = (data: StatsData, now: Date): OverviewLearner[] =>
  data.learners.map((learner) => {
    const mine = data.activity.filter((a) => a.userId === learner.userId);
    const last = mine.reduce<Date | null>((latest, a) => (latest === null || a.at > latest ? a.at : latest), null);
    return {
      userId: learner.userId,
      name: learner.name,
      isAdmin: learner.isAdmin,
      xp: data.xpEvents.filter((e) => e.userId === learner.userId).reduce((sum, e) => sum + e.xp, 0),
      currentStreak: computeStreak(mine.map((a) => a.at), now).currentStreakDays,
      lessonsPassed: new Set(mine.filter((a) => a.firstPass).map((a) => a.lessonId)).size,
      lastActiveAt: last ? last.toISOString() : null,
    };
  });

const buildWeak = (data: StatsData, lookup: LessonLookup, startDay: number | null, userId: string | undefined): Overview["weak"] => {
  const publishedAt = new Map(data.publishedAt.map((p) => [p.lessonId, p.publishedAt]));
  const perLesson = new Map<string, { attempts: number; answered: number; wrong: number }>();
  const perType = new Map<OverviewExerciseType, { answered: number; wrong: number }>();

  for (const attempt of data.attempts) {
    if (attempt.mode === "retry") continue;
    if (userId !== undefined && attempt.userId !== userId) continue;
    if (startDay !== null && dayIndex(attempt.createdAt) < startDay) continue;
    const info = lookup(attempt.lessonId);
    if (!info) continue;
    const since = publishedAt.get(attempt.lessonId);
    if (since && attempt.createdAt < since) continue;

    let answered = 0;
    let wrong = 0;
    for (const [key, record] of Object.entries(attempt.answers)) {
      if (!isRecord(record) || typeof record["correct"] !== "boolean") continue;
      const exerciseIndex = Number(key.split(":")[0]);
      const type = info.exerciseTypes[exerciseIndex];
      if (type === undefined) continue;
      answered += 1;
      const isWrong = record["correct"] === false;
      if (isWrong) wrong += 1;
      const bucket = perType.get(type) ?? { answered: 0, wrong: 0 };
      bucket.answered += 1;
      if (isWrong) bucket.wrong += 1;
      perType.set(type, bucket);
    }
    if (answered === 0) continue;
    const bucket = perLesson.get(attempt.lessonId) ?? { attempts: 0, answered: 0, wrong: 0 };
    bucket.attempts += 1;
    bucket.answered += answered;
    bucket.wrong += wrong;
    perLesson.set(attempt.lessonId, bucket);
  }

  const lessons = [...perLesson.entries()]
    .filter(([, v]) => v.attempts >= WEAK_MIN_ATTEMPTS && v.wrong > 0)
    .map(([lessonId, v]) => ({ lessonId, title: lookup(lessonId)?.title ?? lessonId, attempts: v.attempts, wrongRate: v.wrong / v.answered }))
    .sort((a, b) => b.wrongRate - a.wrongRate || b.attempts - a.attempts)
    .slice(0, WEAK_LESSON_LIMIT);
  const exerciseTypes = [...perType.entries()]
    .map(([type, v]) => ({ type, answered: v.answered, wrong: v.wrong }))
    .filter((t) => t.wrong > 0)
    .sort((a, b) => b.wrong / b.answered - a.wrong / a.answered || b.answered - a.answered);
  return { minAttempts: WEAK_MIN_ATTEMPTS, lessons, exerciseTypes };
};

/** The whole overview from raw rows. Pure: all times are read as Vietnam time (UTC+7). */
export const buildOverview = (query: OverviewQuery, data: StatsData, lookup: LessonLookup, now: Date): Overview => {
  const startDay = rangeStartDay(query.range, now);
  const today = dayIndex(now);
  const mine = data.activity.filter((a) => (query.userId === undefined || a.userId === query.userId) && dayIndex(a.at) <= today);
  const inRange = mine.filter((a) => startDay === null || dayIndex(a.at) >= startDay);

  const perDay = new Map<number, number>();
  for (const a of inRange) perDay.set(dayIndex(a.at), (perDay.get(dayIndex(a.at)) ?? 0) + 1);
  const dailyDays = query.range === "7d" ? 7 : DAILY_MAX_DAYS;
  const daily = Array.from({ length: dailyDays }, (_, i) => {
    const day = today - (dailyDays - 1 - i);
    return { day: dayLabel(day), attempts: perDay.get(day) ?? 0 };
  });

  const passed = inRange.filter((a) => a.firstPass);
  const byLevel = emptyLevels();
  for (const a of passed) {
    const level = byLevel.find((l) => l.difficulty === a.difficulty);
    if (level) level.passed += 1;
  }

  const xp = data.xpEvents
    .filter((e) => (query.userId === undefined || e.userId === query.userId) && (startDay === null || dayIndex(e.at) >= startDay) && dayIndex(e.at) <= today)
    .reduce((sum, e) => sum + e.xp, 0);

  return {
    range: query.range,
    learners: buildLearners(data, now),
    learning: {
      attempts: inRange.length,
      lessonsPassed: new Set(passed.map((a) => a.lessonId)).size,
      xp,
      activeDays: perDay.size,
      currentStreak: computeStreak(mine.map((a) => a.at), now).currentStreakDays,
      daily,
      byLevel,
    },
    weak: buildWeak(data, lookup, startDay, query.userId),
    content: data.content,
  };
};
