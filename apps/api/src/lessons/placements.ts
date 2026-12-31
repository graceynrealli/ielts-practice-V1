import type { Level, Lesson, Roadmap } from "@ielts/shared";

/** The three programs behind the learner's tabs, in the order that decides which place fills `level` and `order`. */
export const TRACKS = ["grammar", "cefr", "ielts"] as const satisfies readonly Roadmap["track"][];
export type Track = (typeof TRACKS)[number];

/** Where a lesson sits in one of the learner's tabs: only placements with a CEFR level count. */
export type LessonPlacement = { lessonId: string; track: Track; level: Level; position: number };
export type Places = ReadonlyMap<Track, { level: Level; order: number }>;

export const placesByLesson = (placements: readonly LessonPlacement[]): Map<string, Places> => {
  const byLesson = new Map<string, Map<Track, { level: Level; order: number }>>();
  for (const { lessonId, track, level, position } of placements) {
    const places = byLesson.get(lessonId) ?? new Map<Track, { level: Level; order: number }>();
    byLesson.set(lessonId, places.set(track, { level, order: position }));
  }
  return byLesson;
};

/** The places a lesson file describes, used while there is no database. */
export const placesFromContent = ({ level, order, tracks }: Lesson): Places => new Map(tracks.map((track) => [track, { level, order }]));

/** The content with `level`, `order` and `tracks` taken from the placements; null when it has no place in any tab. */
export const placedLesson = (content: Lesson, places: Places | undefined): Lesson | null => {
  const first = TRACKS.find((track) => places?.has(track));
  if (!places || !first) return null;
  const { level, order } = places.get(first)!;
  // Keeps the order the file lists its tracks in.
  const tracks = [...content.tracks.filter((t) => places.has(t)), ...TRACKS.filter((t) => places.has(t) && !content.tracks.includes(t))];
  return { ...content, level, order, tracks };
};
