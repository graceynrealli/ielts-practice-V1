import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const sources = readdirSync(__dirname, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx") && !f.endsWith(".test.tsx"));

describe("links inside the games", () => {
  // A plain <a> reloads the whole page, so the shared answers are lost and asked for again.
  it.each(sources)("%s has no plain <a>", (file) => {
    expect(readFileSync(join(__dirname, file), "utf8")).not.toMatch(/<a[\s>]/);
  });
});
