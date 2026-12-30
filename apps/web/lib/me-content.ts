import type { CourseDeck, Roadmap } from "@ielts/shared";
import { fetchCourseDeck, fetchCourseDecks, fetchRoadmap } from "./api";
import { TRACK_ORDER } from "./tracks";

export type MeContent = {
  /** Every roadmap that could be loaded, in TRACK_ORDER. */
  roadmaps: Roadmap[];
  /** Vocabulary decks with their lessons; empty when the course cannot be loaded. */
  decks: CourseDeck[];
};

const loaded = <T>(values: (T | null)[]): T[] => values.flatMap((v) => (v === null ? [] : [v]));

/** Public content the Của tôi pages need. A part that fails is left out and the rest still shows. */
export const fetchMeContent = async (): Promise<MeContent> => {
  const [roadmaps, summaries] = await Promise.all([
    Promise.all(TRACK_ORDER.map((track) => fetchRoadmap(track).catch(() => null))),
    fetchCourseDecks(),
  ]);
  const decks = await Promise.all(summaries.map((deck) => fetchCourseDeck(deck.id).catch(() => null)));
  return { roadmaps: loaded(roadmaps), decks: loaded(decks) };
};
