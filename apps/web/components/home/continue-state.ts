import { continueItems, type ContinueItem, type CourseDeck, type CourseProgress, type ProgressEntry, type Roadmap } from "@ielts/shared";
import type { Block } from "../me/use-me-data";

type Input = {
  roadmaps: readonly Roadmap[];
  decks: readonly CourseDeck[];
  progress: Block<ProgressEntry[]>;
  /** null while the vocabulary progress is loading. */
  course: CourseProgress[] | null;
};

/** What the "Học tiếp" card of the home page shows. No roadmap at all is an error, not "all finished". */
export const homeContinueState = ({ roadmaps, decks, progress, course }: Input): Block<ContinueItem[]> => {
  if (roadmaps.length === 0 || progress.status === "error") return { status: "error" };
  if (progress.status === "loading" || course === null) return { status: "loading" };
  return { status: "ready", data: continueItems({ roadmaps, progress: progress.data, decks, course }) };
};
