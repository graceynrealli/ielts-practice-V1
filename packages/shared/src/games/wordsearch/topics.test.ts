import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { vocabSeedFileSchema } from "../../vocab";
import { VOCAB_TOPIC_LABELS } from "./topics";

describe("VOCAB_TOPIC_LABELS", () => {
  it("has a Vietnamese name for every topic in the seed words", () => {
    const topics = ["a1", "a2"].flatMap((level) => vocabSeedFileSchema.parse(JSON.parse(readFileSync(new URL(`../../../../../content/vocab/${level}.json`, import.meta.url), "utf8"))).words.map((w) => w.topic));
    expect([...new Set(topics)].filter((key) => !VOCAB_TOPIC_LABELS[key])).toEqual([]);
  });
});
