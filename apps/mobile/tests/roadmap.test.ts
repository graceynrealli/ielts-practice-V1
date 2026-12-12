import type { Roadmap } from "@ielts/shared";
import { canPractice } from "../lib/lesson-view";
import { isRoadmapEmpty, parseTrack, toLevelRows } from "../lib/roadmap";

const lesson = (id: string, order: number) => ({ id, slug: id, title: id, order });

describe("roadmap logic", () => {
  it("parseTrack falls back to grammar", () => {
    expect(parseTrack("cefr")).toBe("cefr");
    expect(parseTrack("x")).toBe("grammar");
    expect(parseTrack(undefined)).toBe("grammar");
  });

  it("always returns six levels in order, sorted lessons, empty levels kept", () => {
    const roadmap: Roadmap = { track: "grammar", levels: [{ level: "A2", lessons: [lesson("b", 2), lesson("a", 1)] }] };
    const rows = toLevelRows(roadmap);
    expect(rows.map((r) => r.level)).toEqual(["A1", "A2", "B1", "B2", "C1", "C2"]);
    expect(rows[1]?.lessons.map((l) => l.id)).toEqual(["a", "b"]);
    expect(rows[0]?.lessons).toEqual([]);
  });

  it("detects an empty tab", () => {
    expect(isRoadmapEmpty({ track: "ielts", levels: [] })).toBe(true);
    expect(isRoadmapEmpty({ track: "ielts", levels: [{ level: "A1", lessons: [] }] })).toBe(true);
    expect(isRoadmapEmpty({ track: "cefr", levels: [{ level: "A1", lessons: [lesson("a", 1)] }] })).toBe(false);
  });

  it("canPractice needs exercises and a ready route", () => {
    expect(canPractice({ exercises: [] }, true)).toBe(false);
    expect(canPractice({ exercises: [{} as never] }, false)).toBe(false);
    expect(canPractice({ exercises: [{} as never] }, true)).toBe(true);
  });
});
