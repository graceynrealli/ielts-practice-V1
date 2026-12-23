import { describe, expect, it } from "vitest";
import { buildGhepChu, buildMemoryDeck, buildWordSearch, createRng, pickWords, type GameWord } from "./games";

/** A ván is rebuilt from its seed on the server, so the same seed must keep giving the same output. */
const WORDS = ["house", "water", "money", "apple", "bread", "chair", "river", "table"];
const pool: GameWord[] = WORDS.map((word, i) => ({ id: `w${i}`, word, meaningVi: `nghĩa ${word}`, level: i < 5 ? "A1" : "A2" }));

describe("seeded output stays the same", () => {
  it("word picking", () => {
    const ids = pickWords({ pool, recentIds: ["w0"], learnerLevel: "A2", count: 5, rng: createRng(20) }).map((w) => w.id);
    expect(ids).toMatchInlineSnapshot(`
      [
        "w2",
        "w6",
        "w7",
        "w5",
        "w4",
      ]
    `);
  });
  it("memory deck", () => {
    expect(buildMemoryDeck(pool.slice(0, 3), createRng(21)).map((c) => c.cardId)).toMatchInlineSnapshot(`
      [
        "w2:word",
        "w0:word",
        "w1:meaning",
        "w0:meaning",
        "w2:meaning",
        "w1:word",
      ]
    `);
  });
  it("ghép chữ puzzles sharing one generator", () => {
    const rng = createRng(22);
    expect(pool.slice(0, 3).map((w) => buildGhepChu(w, rng))).toMatchInlineSnapshot(`
      [
        {
          "length": 5,
          "meaningVi": "nghĩa house",
          "slots": [
            null,
            "o",
            null,
            null,
            null,
          ],
          "tiles": [
            "u",
            "j",
            "h",
            "x",
            "e",
            "s",
          ],
          "wordId": "w0",
        },
        {
          "length": 5,
          "meaningVi": "nghĩa water",
          "slots": [
            null,
            null,
            "t",
            null,
            null,
          ],
          "tiles": [
            "a",
            "w",
            "o",
            "e",
            "f",
            "r",
          ],
          "wordId": "w1",
        },
        {
          "length": 5,
          "meaningVi": "nghĩa money",
          "slots": [
            null,
            null,
            null,
            null,
            "y",
          ],
          "tiles": [
            "e",
            "n",
            "g",
            "o",
            "m",
            "q",
          ],
          "wordId": "w2",
        },
      ]
    `);
  });
  it("word search grid", () => {
    expect(buildWordSearch(["house", "water", "money"], 8, createRng(23))).toMatchInlineSnapshot(`
      {
        "cells": [
          [
            "s",
            "f",
            "i",
            "n",
            "x",
            "y",
            "v",
            "q",
          ],
          [
            "i",
            "x",
            "f",
            "k",
            "u",
            "e",
            "y",
            "r",
          ],
          [
            "x",
            "h",
            "u",
            "a",
            "p",
            "n",
            "e",
            "r",
          ],
          [
            "t",
            "o",
            "j",
            "h",
            "b",
            "a",
            "n",
            "e",
          ],
          [
            "f",
            "u",
            "q",
            "c",
            "o",
            "y",
            "o",
            "t",
          ],
          [
            "s",
            "s",
            "e",
            "e",
            "t",
            "o",
            "m",
            "a",
          ],
          [
            "h",
            "e",
            "b",
            "v",
            "t",
            "v",
            "s",
            "w",
          ],
          [
            "a",
            "e",
            "r",
            "q",
            "f",
            "k",
            "g",
            "g",
          ],
        ],
        "placements": [
          {
            "col": 1,
            "dCol": 0,
            "dRow": 1,
            "row": 2,
            "word": "house",
          },
          {
            "col": 7,
            "dCol": 0,
            "dRow": -1,
            "row": 6,
            "word": "water",
          },
          {
            "col": 6,
            "dCol": 0,
            "dRow": -1,
            "row": 5,
            "word": "money",
          },
        ],
        "size": 8,
      }
    `);
  });
});
