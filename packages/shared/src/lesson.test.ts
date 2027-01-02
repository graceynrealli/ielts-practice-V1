import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lessonSchema } from "./lesson";
import { catalogIssues, lessonContentIssues } from "./content-rules";
import { trackSchema } from "./index";

const lessonsDir = join(__dirname, "../../../content/lessons");
const files = readdirSync(lessonsDir).filter((f) => f.endsWith(".json"));

describe("lesson schema", () => {
  it("rejects a choice item whose answer is out of range", () => {
    const bad = {
      id: "a1-00-x", slug: "x", title: "x", level: "A1", order: 1, version: 1,
      sections: [{ type: "text", body: "x" }],
      exercises: [{ type: "choice", difficulty: "easy", title: "t", instruction: "i",
        items: [{ prompt: "p", options: ["a", "b"], answer: 2, explanation: "e" }] }],
    };
    expect(lessonSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects a table row with the wrong number of cells", () => {
    const bad = {
      id: "a1-00-x", slug: "x", title: "x", level: "A1", order: 1, version: 1,
      sections: [{ type: "table", headers: ["a", "b"], rows: [["only-one"]] }],
      exercises: [{ type: "fill", difficulty: "easy", title: "t", instruction: "i",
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
    exercises: [{ type, difficulty: "easy", title: "t", instruction: "i", items }],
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
    exercises: [{ type: "fill", difficulty: "easy", title: "t", instruction: "i",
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

  it("passes the shared content rules", () => {
    expect(lessonContentIssues(lesson)).toEqual([]);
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

const base = {
  id: "a1-00-x", slug: "x", title: "x", level: "A1", order: 1, version: 1,
  sections: [{ type: "text", body: "x" }],
};

describe("fix alsoWrong", () => {
  const exercise = (item: object) => ({
    ...base,
    exercises: [{ type: "fix", difficulty: "easy", title: "t", instruction: "i", items: [item] }],
  });
  const fix = { sentence: "She go to school every days", wrongIndex: 1, correction: "goes", explanation: "e" };

  it("accepts another wrong word with its own correction", () => {
    const ok = lessonSchema.safeParse(exercise({ ...fix, alsoWrong: [{ index: 5, correction: "day" }] }));
    expect(ok.success).toBe(true);
  });

  it("rejects an index that repeats the main one or points outside the sentence", () => {
    expect(lessonSchema.safeParse(exercise({ ...fix, alsoWrong: [{ index: 1, correction: "x" }] })).success).toBe(false);
    expect(lessonSchema.safeParse(exercise({ ...fix, alsoWrong: [{ index: 9, correction: "x" }] })).success).toBe(false);
  });
});

describe("catalogIssues", () => {
  it("flags duplicate id, slug and position", () => {
    const a = { id: "a1-01-x", slug: "x", level: "A1", order: 1 };
    expect(catalogIssues([a, { ...a }]).map((i) => i.path).sort()).toEqual(["id", "order", "slug"]);
    expect(catalogIssues([a, { id: "a1-02-y", slug: "y", level: "A1", order: 2 }])).toEqual([]);
  });
});

describe("lessonContentIssues", () => {
  const lesson = (exercises: unknown) => lessonSchema.parse({ ...base, exercises });
  it("flags duplicate options, order sentences with other words, and a correction equal to the wrong word", () => {
    const issues = lessonContentIssues(
      lesson([
        { type: "choice", difficulty: "easy", title: "t", instruction: "i", items: [{ prompt: "p", options: ["a", "A"], answer: 0, explanation: "e" }] },
        { type: "order", difficulty: "easy", title: "t", instruction: "i", items: [{ prompt: "p", words: ["I", "am", "ok"], answer: "I am fine", explanation: "e" }] },
        { type: "fix", difficulty: "easy", title: "t", instruction: "i", items: [{ sentence: "She go there", wrongIndex: 1, correction: "go", explanation: "e" }] },
      ]),
    );
    expect(issues.map((i) => i.path)).toEqual([
      "exercises.0.items.0.options",
      "exercises.1.items.0.answer",
      "exercises.2.items.0.correction",
    ]);
  });
});

describe("pronunciation content", () => {
  const base = {
    id: "a1-99-x", slug: "x", title: "t", level: "A1", order: 99, version: 1,
    exercises: [{ type: "choice", difficulty: "easy", title: "t", instruction: "i",
      items: [{ prompt: "p", options: ["a", "b"], answer: 0, explanation: "e" }] }],
  };
  const withSection = (section: unknown) => lessonSchema.safeParse({ ...base, sections: [section] });

  it("accepts a pronunciation section with an audio id", () => {
    const r = withSection({ type: "pronunciation", items: [{ symbol: "θ", word: "think", ipa: "θɪŋk", audio: "ipa/think", note: "Lưỡi giữa răng" }] });
    expect(r.success).toBe(true);
  });

  it("rejects characters outside the IPA set and bad audio ids", () => {
    expect(withSection({ type: "pronunciation", items: [{ word: "think", ipa: "θɪŋk!" }] }).success).toBe(false);
    expect(withSection({ type: "pronunciation", items: [{ word: "think", ipa: "θɪŋk", audio: "../x" }] }).success).toBe(false);
    expect(withSection({ type: "pronunciation", items: [] }).success).toBe(false);
  });

  it("accepts optional audio on choice and tap items without changing them", () => {
    const r = lessonSchema.safeParse({ ...base, sections: [{ type: "text", body: "x" }], exercises: [
      { type: "choice", difficulty: "easy", title: "t", instruction: "i",
        items: [{ prompt: "p", options: ["ship", "sheep"], answer: 1, audio: "ipa/sheep", explanation: "e" }] },
      { type: "tap", difficulty: "medium", title: "t", instruction: "i",
        items: [{ sentence: "I like it", answerIndex: 1, audio: "ipa/like", explanation: "e" }] },
    ] });
    expect(r.success).toBe(true);
  });
});

describe("audio ids used by lessons", () => {
  it("point at files that exist in apps/web/public/audio", () => {
    const audioDir = join(__dirname, "../../../apps/web/public/audio");
    const missing: string[] = [];
    const visit = (value: unknown): void => {
      if (Array.isArray(value)) return value.forEach(visit);
      if (typeof value !== "object" || value === null) return;
      for (const [key, v] of Object.entries(value)) {
        if (key === "audio" && typeof v === "string" && !existsSync(join(audioDir, `${v}.mp3`))) missing.push(v);
        else visit(v);
      }
    };
    for (const file of files) visit(JSON.parse(readFileSync(join(lessonsDir, file), "utf8")));
    expect(missing).toEqual([]);
  });
});

describe("validation messages shown to the author", () => {
  const messages = (input: unknown): string[] => {
    const result = lessonSchema.safeParse(input);
    return result.success ? [] : result.error.issues.map((i) => i.message);
  };
  const english = /\b(must|required|string|array|number|expected|invalid|every|received)\b/i;

  it.each([
    ["an empty object", {}],
    ["wrong types and empty values", {
      id: "Bad Id", slug: "", title: "", level: "Z9", order: -1, version: 1.5, tracks: [],
      sections: [{ type: "nope" }], exercises: "x",
    }],
    ["broken items", {
      id: "a1-00-x", slug: "x", title: "x", level: "A1", order: 1, version: 1,
      sections: [{ type: "table", headers: ["a", "b"], rows: [["1"]] }, { type: "pronunciation", items: [{ word: "", ipa: "!", audio: "x" }] }],
      exercises: [
        { type: "choice", difficulty: "x", title: "", instruction: "i", items: [{ prompt: "", options: ["a"], answer: -1, explanation: "" }] },
        { type: "choice", difficulty: "easy", title: "t", instruction: "i", items: [{ prompt: "p", options: ["a", "b"], answer: 5, explanation: "e" }] },
        { type: "tap", difficulty: "easy", title: "t", instruction: "i", items: [{ sentence: "a", answerIndex: 9, explanation: "e" }] },
        { type: "fix", difficulty: "easy", title: "t", instruction: "i", items: [{ sentence: "a b", wrongIndex: 9, correction: "c", explanation: "e", remove: "y", alsoWrong: [{ index: 8, correction: "" }] }] },
        { type: "nope" },
      ],
    }],
  ])("are Vietnamese for %s", (_, input) => {
    const found = messages(input);
    expect(found.length).toBeGreaterThan(0);
    expect(found.filter((m) => english.test(m))).toEqual([]);
  });
});
