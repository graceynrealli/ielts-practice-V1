import { describe, expect, it } from "vitest";
import type { GameWord } from "../core";
import { dropOverlapping } from "./words";

const words = (...list: string[]): GameWord[] => list.map((word) => ({ id: word, word, meaningVi: word, level: "A1" }));

describe("dropOverlapping", () => {
  it("drops words hidden inside a kept word, forwards or backwards, keeping the order", () => {
    expect(dropOverlapping(words("ear", "bear", "cat", "tac")).map((w) => w.word)).toEqual(["ear", "cat"]);
  });
  it("drops a shorter word that reads backwards inside a kept one", () => {
    expect(dropOverlapping(words("stop", "pot", "dog")).map((w) => w.word)).toEqual(["stop", "dog"]);
  });
});
