import type { ApiClient, CourseDeck, Roadmap, Track } from "@ielts/shared";

/** The order that decides ties in "Học tiếp" (FEAT-033); not the order of the roadmap tabs. */
export const CONTINUE_TRACKS: readonly Track[] = ["grammar", "cefr", "ielts"];

type HomeApi = Pick<ApiClient, "getRoadmap" | "getCourseDecks" | "getCourseDeck">;

const loaded = <T,>(values: (T | null)[]): T[] => values.flatMap((v) => (v === null ? [] : [v]));

/** The public content of the home page. A part that fails is left out; no roadmap at all is an error. */
export const loadHomeContent = async (api: HomeApi): Promise<{ roadmaps: Roadmap[]; decks: CourseDeck[] }> => {
  const [roadmaps, summaries] = await Promise.all([
    Promise.all(CONTINUE_TRACKS.map((track) => api.getRoadmap(track).catch(() => null))),
    api.getCourseDecks().catch(() => []),
  ]);
  const decks = await Promise.all(summaries.map((deck) => api.getCourseDeck(deck.id).catch(() => null)));
  const found = loaded(roadmaps);
  if (found.length === 0) throw new Error("No roadmap could be loaded");
  return { roadmaps: found, decks: loaded(decks) };
};
