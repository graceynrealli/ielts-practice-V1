import { describe, expect, it } from "vitest";
import { filledSlots, place } from "../board";
import { actionId, boardFor, clockOffset, newerView, secondsLeft } from "./client";

const view = (version: number, roomId = "r1") => ({ version, roomId });

describe("duel client", () => {
  it("ignores an older state of the same room, never of another", () => {
    expect(newerView(view(5), view(4))).toEqual(view(5));
    expect(newerView(view(5), view(6))).toEqual(view(6));
    // The same version again is the server filling something in, such as XP.
    const again = view(5);
    expect(newerView(view(5), again)).toBe(again);
    expect(newerView(view(5), view(1, "r2"))).toEqual(view(1, "r2"));
    expect(newerView(null, view(1))).toEqual(view(1));
  });

  it("counts down by the server's clock, never below zero", () => {
    // This device is 10 seconds behind the server.
    const offset = clockOffset("1970-01-01T00:01:00.000Z", 50_000);
    expect(secondsLeft("1970-01-01T00:01:30.000Z", offset, 50_000)).toBe(30);
    expect(secondsLeft("1970-01-01T00:01:30.000Z", offset, 99_000)).toBe(0);
  });

  it("puts opened hints on the board, keeping what was already placed", () => {
    const puzzle = { slots: [null, "e", null, null, null], tiles: ["m", "l", "a", "o", "n"] };
    const typed = place(boardFor(puzzle, []), 1);
    const hinted = boardFor(puzzle, [{ position: 2, letter: "m" }], typed);
    expect(filledSlots(hinted)).toEqual(["l", "m", null, null]);
    expect(hinted.locked[2]).toBe(true);
  });

  it("starts a new board for another puzzle", () => {
    const first = place(boardFor({ slots: [null, "a"], tiles: ["b", "c"] }, []), 0);
    expect(filledSlots(boardFor({ slots: [null, "x"], tiles: ["d", "e"] }, [], first))).toEqual([null]);
  });

  it("makes action ids the server accepts", () => {
    expect(actionId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(actionId()).not.toBe(actionId());
  });
});
