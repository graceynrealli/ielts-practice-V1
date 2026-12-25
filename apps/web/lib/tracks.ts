import type { Level, ProgressEntry, Track } from "@ielts/shared";
import { trackSchema } from "@ielts/shared";

export const TRACK_LABELS: Record<Track, string> = {
  ielts: "IELTS",
  cefr: "CEFR",
  grammar: "Ngữ pháp",
};

/** The default track comes first, so the first tab is the one the page opens on. */
export const TRACK_ORDER: readonly Track[] = ["grammar", "cefr", "ielts"];

/** One plain line under the tabs: what each track is, for people who do not know the terms. */
export const TRACK_HINTS: Record<Track, string> = {
  grammar: "Học ngữ pháp từ cơ bản, từng bước một.",
  cefr: "CEFR là thang trình độ quốc tế, từ A1 (mới bắt đầu) đến C2 (rất giỏi).",
  ielts: "Luyện các bài thường gặp trong kỳ thi IELTS.",
};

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

/** done: completed. current: the lesson "Học tiếp" points at. learning: started but not the next one. todo: waits. */
export type NodeState = "done" | "current" | "learning" | "todo";

export const nodeState = (entry: ProgressEntry | undefined, isNext: boolean): NodeState => {
  if (entry?.status === "completed") return "done";
  if (isNext) return "current";
  return entry?.status === "in_progress" ? "learning" : "todo";
};

/** Words for the node (screen readers): real progress, not just the look. */
export const nodeLabel = (state: NodeState, entry: ProgressEntry | undefined): string => {
  if (state === "done") return "Đã xong";
  if (entry?.status === "in_progress") return STATUS_LABELS.in_progress;
  return state === "current" ? "Bài tiếp theo" : STATUS_LABELS.not_started;
};

/** Sideways shift of each node so the path winds (in px, repeats every 6). */
export const PATH_OFFSETS: readonly number[] = [0, -46, 46, -30, 30, 0];
export const pathOffset = (index: number): number => PATH_OFFSETS[index % PATH_OFFSETS.length] ?? 0;
