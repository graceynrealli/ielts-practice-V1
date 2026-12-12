import type { Exercise } from "./lesson";

type FixItem = Extract<Exercise, { type: "fix" }>["items"][number];

export interface FixTarget {
  index: number;
  correction: string;
  accepted: readonly string[];
}

/** Every word of a `fix` sentence that counts as a right tap, the main one first. */
export const fixTargets = (item: FixItem): FixTarget[] => [
  { index: item.wrongIndex, correction: item.correction, accepted: item.accepted ?? [item.correction] },
  ...(item.alsoWrong ?? []).map((alt) => ({
    index: alt.index,
    correction: alt.correction,
    accepted: alt.accepted ?? [alt.correction],
  })),
];
