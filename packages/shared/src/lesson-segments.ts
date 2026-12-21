import type { Section } from "./lesson";

export type LessonSegment = { id: string; title: string; sections: Section[] };

const MAX_WEIGHT = 1100;
const MAX_SEGMENTS = 6;
const FALLBACK_TITLE = "Nội dung";

const sectionWeight = (s: Section): number => {
  switch (s.type) {
    case "text":
    case "tip":
      return s.body.length;
    case "table":
      return s.rows.reduce((sum, row) => sum + row.reduce((n, c) => n + c.length, 0), 0);
    case "example":
      return s.en.length + s.vi.length + (s.note?.length ?? 0);
    case "pronunciation":
      return s.items.reduce((sum, e) => sum + e.word.length + e.ipa.length + (e.note?.length ?? 0), 0);
  }
};

type Chunk = { title: string; sections: Section[]; weight: number };

const startsUnit = (s: Section): boolean =>
  (s.type === "text" || s.type === "table") && s.title !== undefined && s.title !== "";

const toUnits = (sections: Section[]): Chunk[] => {
  const units: Chunk[] = [];
  for (const s of sections) {
    const current = units[units.length - 1];
    if (current === undefined || startsUnit(s)) {
      units.push({
        title: startsUnit(s) && "title" in s && s.title ? s.title : FALLBACK_TITLE,
        sections: [s],
        weight: sectionWeight(s),
      });
    } else {
      current.sections.push(s);
      current.weight += sectionWeight(s);
    }
  }
  return units;
};

const join = (a: Chunk, b: Chunk): Chunk => ({
  title: a.title,
  sections: [...a.sections, ...b.sections],
  weight: a.weight + b.weight,
});

/** Split lesson sections into at most 6 reading segments of about 1100 characters. */
export function segmentLesson(sections: Section[]): LessonSegment[] {
  const chunks: Chunk[] = [];
  for (const unit of toUnits(sections)) {
    const last = chunks[chunks.length - 1];
    if (last !== undefined && last.weight + unit.weight <= MAX_WEIGHT) {
      chunks[chunks.length - 1] = join(last, unit);
    } else {
      chunks.push(unit);
    }
  }
  while (chunks.length > MAX_SEGMENTS) {
    let best = 0;
    let bestWeight = Infinity;
    for (let i = 0; i < chunks.length - 1; i++) {
      const w = chunks[i]!.weight + chunks[i + 1]!.weight;
      if (w < bestWeight) {
        bestWeight = w;
        best = i;
      }
    }
    chunks.splice(best, 2, join(chunks[best]!, chunks[best + 1]!));
  }
  return chunks.map((c, i) => ({ id: `seg-${i}`, title: c.title, sections: c.sections }));
}
