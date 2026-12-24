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
          "exampleEn": "",
          "length": 5,
          "maxHints": 2,
          "meaningVi": "nghĩa house",
          "pos": "",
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
          "topic": "",
          "word": "house",
          "wordId": "w0",
        },
        {
          "exampleEn": "",
          "length": 5,
          "maxHints": 2,
          "meaningVi": "nghĩa water",
          "pos": "",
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
          "topic": "",
          "word": "water",
          "wordId": "w1",
        },
        {
          "exampleEn": "",
          "length": 5,
          "maxHints": 2,
          "meaningVi": "nghĩa money",
          "pos": "",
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
          "topic": "",
          "word": "money",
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
            "i",
            "w",
            "t",
            "n",
            "r",
            "s",
            "u",
            "a",
          ],
          [
            "t",
            "r",
            "e",
            "r",
            "u",
            "s",
            "y",
            "e",
          ],
          [
            "r",
            "h",
            "o",
            "h",
            "e",
            "n",
            "e",
            "r",
          ],
          [
            "o",
            "o",
            "e",
            "t",
            "o",
            "h",
            "n",
            "e",
          ],
          [
            "e",
            "u",
            "a",
            "u",
            "e",
            "s",
            "o",
            "t",
          ],
          [
            "e",
            "s",
            "e",
            "e",
            "i",
            "e",
            "m",
            "a",
          ],
          [
            "t",
            "e",
            "o",
            "u",
            "i",
            "n",
            "e",
            "w",
          ],
          [
            "h",
            "s",
            "a",
            "a",
            "w",
            "r",
            "w",
            "w",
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
