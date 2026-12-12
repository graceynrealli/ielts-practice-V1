import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lessonSchema } from "./lesson";
import { trackSchema } from "./index";

const lessonsDir = join(__dirname, "../../../content/lessons");
const files = readdirSync(lessonsDir).filter((f) => f.endsWith(".json"));

describe("lesson schema", () => {
  it("rejects a choice item whose answer is out of range", () => {
    const bad = {
      id: "a1-00-x", slug: "x", title: "x", level: "A1", order: 1, version: 1,
      sections: [{ type: "text", body: "x" }],
      exercises: [{ type: "choice", title: "t", instruction: "i",
        items: [{ prompt: "p", options: ["a", "b"], answer: 2, explanation: "e" }] }],
    };
    expect(lessonSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects a table row with the wrong number of cells", () => {
    const bad = {
      id: "a1-00-x", slug: "x", title: "x", level: "A1", order: 1, version: 1,
      sections: [{ type: "table", headers: ["a", "b"], rows: [["only-one"]] }],
      exercises: [{ type: "fill", title: "t", instruction: "i",
        items: [{ prompt: "p", answers: ["a"], explanation: "e" }] }],
    };
    expect(lessonSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects an unknown level", () => {
    expect(lessonSchema.safeParse({ level: "Z9" }).success).toBe(false);
  });
});

describe("lesson exercise extensions", () => {
  const lessonWith = (type: string, items: unknown[]) => ({
    id: "a1-00-x", slug: "x", title: "x", level: "A1", order: 1, version: 1,
    sections: [{ type: "text", body: "x" }],
    exercises: [{ type, title: "t", instruction: "i", items }],
  });
  const ok = (type: string, item: unknown) => lessonSchema.safeParse(lessonWith(type, [item])).success;

  describe("tap", () => {
    const tap = (answerIndex: number, sentence = "She likes tea, not coffee.") => ({
      sentence, answerIndex, explanation: "e",
    });
    it("accepts an index pointing at a word", () => {
      expect(ok("tap", tap(0))).toBe(true);
      expect(ok("tap", tap(2))).toBe(true);
      expect(ok("tap", tap(4))).toBe(true);
    });
    it("rejects an index pointing at punctuation", () => {
      expect(ok("tap", tap(1, "Hello , world"))).toBe(false);
      expect(ok("tap", tap(2, "Wait ... !"))).toBe(false);
    });
    it("rejects an index outside the sentence, negative or fractional", () => {
      expect(ok("tap", tap(5))).toBe(false);
      expect(ok("tap", tap(-1))).toBe(false);
      expect(ok("tap", tap(1.5))).toBe(false);
    });
    it("requires explanation and non-empty sentence", () => {
      expect(ok("tap", { sentence: "A b", answerIndex: 0 })).toBe(false);
      expect(ok("tap", tap(0, ""))).toBe(false);
    });
    it("does not allow a tap item in a choice level", () => {
      expect(ok("choice", tap(0))).toBe(false);
    });
  });

  describe("fix", () => {
    const base = { sentence: "She has a long hair.", wrongIndex: 2, correction: "bỏ a", explanation: "e" };
    it("still accepts the old shape", () => {
      expect(ok("fix", { ...base, correction: "goes" })).toBe(true);
    });
    it("accepts remove and accepted", () => {
      expect(ok("fix", { ...base, remove: true })).toBe(true);
      expect(ok("fix", { ...base, accepted: ["x", "y"] })).toBe(true);
    });
    it("rejects an empty or blank accepted list and a non-boolean remove", () => {
      expect(ok("fix", { ...base, accepted: [] })).toBe(false);
      expect(ok("fix", { ...base, accepted: [""] })).toBe(false);
      expect(ok("fix", { ...base, remove: "yes" })).toBe(false);
    });
    it("still rejects wrongIndex on punctuation", () => {
      expect(ok("fix", { ...base, sentence: "Hello , world", wrongIndex: 1 })).toBe(false);
    });
  });

  describe("order", () => {
    const base = { prompt: "p", words: ["are", "These", "new", "books"], answer: "These books are new.", explanation: "e" };
    it("still accepts the old shape", () => {
      expect(ok("order", base)).toBe(true);
    });
    it("accepts alsoAccept and rejects empty strings in it", () => {
      expect(ok("order", { ...base, alsoAccept: ["These are new books."] })).toBe(true);
      expect(ok("order", { ...base, alsoAccept: [""] })).toBe(false);
    });
  });
});

describe("lesson tracks", () => {
  const base = {
    id: "a1-00-x", slug: "x", title: "x", level: "A1", order: 1, version: 1,
    sections: [{ type: "text", body: "x" }],
    exercises: [{ type: "fill", title: "t", instruction: "i",
      items: [{ prompt: "p", answers: ["a"], explanation: "e" }] }],
  };

  it("defaults tracks to grammar and cefr when the field is missing", () => {
    expect(lessonSchema.parse(base).tracks).toEqual(["grammar", "cefr"]);
  });

  it("keeps explicit tracks", () => {
    expect(lessonSchema.parse({ ...base, tracks: ["ielts"] }).tracks).toEqual(["ielts"]);
  });

  it("rejects an empty tracks array", () => {
    expect(lessonSchema.safeParse({ ...base, tracks: [] }).success).toBe(false);
  });

  it("rejects an unknown track value", () => {
    expect(lessonSchema.safeParse({ ...base, tracks: ["toeic"] }).success).toBe(false);
  });

  it("accepts exactly the values of trackSchema", () => {
    for (const track of trackSchema.options) {
      expect(lessonSchema.safeParse({ ...base, tracks: [track] }).success).toBe(true);
    }
  });
});

describe.each(files)("content/lessons/%s", (file) => {
  const lesson = lessonSchema.parse(JSON.parse(readFileSync(join(lessonsDir, file), "utf8")));

  it("matches its file name", () => {
    expect(`${lesson.id}.json`).toBe(file);
  });

  it("fix items point at a word that differs from the correction", () => {
    for (const ex of lesson.exercises) {
      if (ex.type !== "fix") continue;
      for (const item of ex.items) {
        const word = item.sentence.trim().split(/\s+/)[item.wrongIndex];
        expect(word).not.toBe(item.correction);
      }
    }
  });

  it("translate items list their model answer as accepted", () => {
    for (const ex of lesson.exercises) {
      if (ex.type !== "translate") continue;
      for (const item of ex.items) {
        const norm = (s: string) => s.toLowerCase().replace(/[.,!?]/g, "").trim();
        expect(item.answers.map(norm)).toContain(norm(item.modelAnswer));
      }
    }
  });
});
