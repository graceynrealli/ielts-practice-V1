import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lessonSchema } from "./lesson";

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
