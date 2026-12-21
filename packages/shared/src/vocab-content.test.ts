import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { vocabSeedFileSchema, type VocabSeedFile } from "./vocab";

const dir = join(__dirname, "../../../content/vocab");
const files: VocabSeedFile[] = readdirSync(dir)
  .filter((name) => name.endsWith(".json"))
  .map((name) => vocabSeedFileSchema.parse(JSON.parse(readFileSync(join(dir, name), "utf8"))));

describe("content/vocab seed files", () => {
  it("every file matches the schema", () => {
    expect(files.length).toBeGreaterThanOrEqual(2);
  });
  it("no word appears twice across files", () => {
    const all = files.flatMap((f) => f.words.map((w) => w.word));
    expect(new Set(all).size).toBe(all.length);
  });
  it("has enough words for the games (200+, 40+ five-letter words)", () => {
    const all = files.flatMap((f) => f.words);
    expect(all.length).toBeGreaterThanOrEqual(200);
    expect(all.filter((w) => w.word.length === 5).length).toBeGreaterThanOrEqual(40);
  });
});
