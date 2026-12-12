import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lessonSchema, type Section } from "./lesson";
import { segmentLesson } from "./lesson-segments";

const lessonsDir = join(__dirname, "../../../content/lessons");
const files = readdirSync(lessonsDir).filter((f) => f.endsWith(".json"));

describe("segmentLesson", () => {
  it.each(files)("segments %s into 1..6 ordered non-empty parts", (file) => {
    const lesson = lessonSchema.parse(JSON.parse(readFileSync(join(lessonsDir, file), "utf8")));
    const segs = segmentLesson(lesson.sections);
    expect(segs.length).toBeGreaterThanOrEqual(1);
    expect(segs.length).toBeLessThanOrEqual(6);
    for (const s of segs) expect(s.sections.length).toBeGreaterThan(0);
    expect(segs.flatMap((s) => s.sections)).toEqual(lesson.sections);
    expect(segs.map((s) => s.id)).toEqual(segs.map((_, i) => `seg-${i}`));
    expect(segmentLesson(lesson.sections)).toEqual(segs);
  });

  it("handles a single-section lesson", () => {
    const sections: Section[] = [{ type: "text", title: "Một", body: "x" }];
    expect(segmentLesson(sections)).toEqual([{ id: "seg-0", title: "Một", sections }]);
  });

  it("keeps a leading tip as an untitled unit with fallback title", () => {
    const sections: Section[] = [
      { type: "tip", kind: "tip", body: "mẹo" },
      { type: "text", title: "A", body: "a".repeat(1000) },
      { type: "text", title: "B", body: "b".repeat(1000) },
    ];
    const segs = segmentLesson(sections);
    expect(segs[0]!.title).toBe("Nội dung");
    expect(segs[0]!.sections[0]).toEqual(sections[0]);
    expect(segs.flatMap((s) => s.sections)).toEqual(sections);
  });

  it("attaches examples to the current unit and caps at 6 segments", () => {
    const sections: Section[] = [];
    for (let i = 0; i < 10; i++) {
      sections.push({ type: "text", title: `T${i}`, body: "x".repeat(1000) });
      sections.push({ type: "example", en: "a", vi: "b" });
    }
    const segs = segmentLesson(sections);
    expect(segs).toHaveLength(6);
    expect(segs[0]!.title).toBe("T0");
    expect(segs.flatMap((s) => s.sections)).toEqual(sections);
  });

  it("returns an empty array for empty input", () => {
    expect(segmentLesson([])).toEqual([]);
  });
});
