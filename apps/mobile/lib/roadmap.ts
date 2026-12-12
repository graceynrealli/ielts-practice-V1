import { trackSchema, type Level, type Roadmap, type RoadmapLesson, type Track } from "@ielts/shared";

export const TRACK_LABELS: Record<Track, string> = { ielts: "IELTS", cefr: "CEFR", grammar: "Ngữ pháp" };
export const TRACK_ORDER: readonly Track[] = ["ielts", "cefr", "grammar"];
export const DEFAULT_TRACK: Track = "grammar";

export const LEVEL_ORDER: readonly Level[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const LEVEL_LABELS: Record<Level, string> = {
  A1: "A1 · Căn bản",
  A2: "A2 · Sơ cấp",
  B1: "B1 · Trung cấp",
  B2: "B2 · Trung cấp cao",
  C1: "C1 · Cao cấp",
  C2: "C2 · Thành thạo",
};

/** Falls back to the default tab for anything unknown. */
export const parseTrack = (value: unknown): Track => {
  const parsed = trackSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_TRACK;
};

export type LevelRow = { level: Level; lessons: RoadmapLesson[] };

/** Always six levels in order; a level without lessons has an empty list ("Đang soạn"). */
export const toLevelRows = (roadmap: Roadmap): LevelRow[] =>
  LEVEL_ORDER.map((level) => ({
    level,
    lessons: [...(roadmap.levels.find((l) => l.level === level)?.lessons ?? [])].sort((a, b) => a.order - b.order),
  }));

/** A whole tab with no lesson shows one message instead of six empty levels. */
export const isRoadmapEmpty = (roadmap: Roadmap): boolean => roadmap.levels.every((l) => l.lessons.length === 0);
