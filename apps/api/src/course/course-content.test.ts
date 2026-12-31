import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseCourseFile } from "@ielts/shared";
import { describe, expect, it } from "vitest";

const dir = join(__dirname, "../../../../content/courses");

describe("content/courses", () => {
  it.each(readdirSync(dir).filter((name) => name.endsWith(".json")))("%s can be imported", (name) => {
    expect(parseCourseFile(JSON.parse(readFileSync(join(dir, name), "utf8")))).toHaveProperty("file");
  });
});

describe("the A1 course", () => {
  const files = readdirSync(dir).filter((name) => name.startsWith("cefr-a1-"));

  it("is one deck with every lesson and no card twice", () => {
    expect(files).toEqual(["cefr-a1-basic.json"]);
    const parsed = parseCourseFile(JSON.parse(readFileSync(join(dir, "cefr-a1-basic.json"), "utf8")));
    if (!("file" in parsed)) throw new Error("not importable");
    const cards = parsed.file.lessons.flatMap((lesson) => lesson.cards);
    expect(parsed.file.lessons).toHaveLength(92);
    expect(cards).toHaveLength(1092);
    expect(new Set(cards.map((c) => `${c.word.toLowerCase()}|${c.pos}`)).size).toBe(1092);
  });
});
