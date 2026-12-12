import type { Lesson, Section } from "@ielts/shared";

export const PRACTICE_ROUTE_READY = true;

/** The practice button shows only when the lesson has exercises (and the route exists). */
export const canPractice = (lesson: Pick<Lesson, "exercises">, routeReady: boolean = PRACTICE_ROUTE_READY): boolean =>
  routeReady && lesson.exercises.length > 0;

export type SectionGroup =
  | { kind: "card"; sections: Section[] }
  | { kind: "tip"; section: Extract<Section, { type: "tip" }> };

/** Text, table and example sections that follow each other share one card; every tip stands alone under it. */
export const groupSections = (sections: readonly Section[]): SectionGroup[] => {
  const groups: SectionGroup[] = [];
  for (const section of sections) {
    if (section.type === "tip") {
      groups.push({ kind: "tip", section });
      continue;
    }
    const last = groups[groups.length - 1];
    if (last?.kind === "card") last.sections.push(section);
    else groups.push({ kind: "card", sections: [section] });
  }
  return groups;
};
