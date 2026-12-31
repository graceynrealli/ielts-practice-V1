import type { ApiClient, CourseDeck, Roadmap, Track } from "@ielts/shared";
import { DEFAULT_TRACK } from "./roadmap";

/** The order that decides ties in "Học tiếp" (FEAT-033); not the order of the roadmap tabs. */
export const CONTINUE_TRACKS: readonly Track[] = ["grammar", "cefr", "ielts"];

/** `partial`: something is missing, so it is worth reading again. */
type HomeContent = { roadmaps: Roadmap[]; decks: CourseDeck[]; partial: boolean };

type HomeApi = Pick<ApiClient, "getRoadmap" | "getCourseDecks" | "getCourseDeck">;

const loaded = <T,>(values: (T | null)[]): T[] => values.flatMap((v) => (v === null ? [] : [v]));

/** The public content of the home page. A part that fails is left out; without the grammar roadmap it is an error. */
export const loadHomeContent = async (api: HomeApi): Promise<HomeContent> => {
  const [roadmaps, summaries] = await Promise.all([
    Promise.all(CONTINUE_TRACKS.map((track) => api.getRoadmap(track).catch(() => null))),
    api.getCourseDecks().catch(() => null),
  ]);
  const decks = await Promise.all((summaries ?? []).map((deck) => api.getCourseDeck(deck.id).catch(() => null)));
  const found = loaded(roadmaps);
  if (!found.some((roadmap) => roadmap.track === DEFAULT_TRACK)) throw new Error("The default roadmap could not be loaded");
  const partial = summaries === null || found.length < roadmaps.length || decks.includes(null);
  return { roadmaps: found, decks: loaded(decks), partial };
};
