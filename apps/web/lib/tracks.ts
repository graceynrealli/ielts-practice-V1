import type { Level, ProgressEntry, Track } from "@ielts/shared";
import { trackSchema } from "@ielts/shared";

export const TRACK_LABELS: Record<Track, string> = {
  ielts: "IELTS",
  cefr: "CEFR",
  grammar: "Ngữ pháp",
};

export const TRACK_ORDER: readonly Track[] = ["ielts", "cefr", "grammar"];

export const LEVEL_LABELS: Record<Level, string> = {
  A1: "A1 · Căn bản",
  A2: "A2 · Sơ cấp",
  B1: "B1 · Trung cấp",
  B2: "B2 · Trung cấp cao",
  C1: "C1 · Cao cấp",
  C2: "C2 · Thành thạo",
};

export const DEFAULT_TRACK: Track = "grammar";

/** Reads `?track=`; anything unknown falls back to the default tab. */
export const parseTrack = (value: string | string[] | undefined): Track => {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = trackSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_TRACK;
};

export const progressByLesson = (entries: readonly ProgressEntry[]): Map<string, ProgressEntry> =>
  new Map(entries.map((entry) => [entry.lessonId, entry]));

export const STATUS_LABELS = {
  not_started: "Chưa học",
  in_progress: "Đang học",
  completed: "Hoàn thành",
} as const;

export const statusOf = (entry: ProgressEntry | undefined): keyof typeof STATUS_LABELS =>
  entry?.status ?? "not_started";
