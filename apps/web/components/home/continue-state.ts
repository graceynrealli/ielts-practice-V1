import { continueItems, type ContinueItem, type CourseDeck, type CourseProgress, type ProgressEntry, type Roadmap } from "@ielts/shared";
import { DEFAULT_TRACK } from "../../lib/tracks";
import type { Block } from "../me/use-me-data";

export const hasDefaultRoadmap = (roadmaps: readonly Roadmap[]): boolean => roadmaps.some((r) => r.track === DEFAULT_TRACK);

type Input = {
  roadmaps: readonly Roadmap[];
  decks: readonly CourseDeck[];
  progress: Block<ProgressEntry[]>;
  /** null while the vocabulary progress is loading. */
  course: CourseProgress[] | null;
};

/** What the "Học tiếp" card shows. Without the default roadmap it is an error, never "all finished" or another track. */
export const homeContinueState = ({ roadmaps, decks, progress, course }: Input): Block<ContinueItem[]> => {
  if (!hasDefaultRoadmap(roadmaps) || progress.status === "error") return { status: "error" };
  if (progress.status === "loading" || course === null) return { status: "loading" };
  return { status: "ready", data: continueItems({ roadmaps, progress: progress.data, decks, course }) };
};
