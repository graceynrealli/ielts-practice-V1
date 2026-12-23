import { describe, expect, it } from "vitest";
import { BAN_CHU } from "./config";
import { aimDots, aimFromPoint, bubbleFontSize, cellCenter, colsInRow, courtScale, reachableWords, traceShot } from "./geometry";
import type { BanChuBubble } from "./types";

const bubble = (id: number, row: number, col: number, word: string | null = `word${id}`): BanChuBubble => ({
  id, row, col, color: word === null ? -1 : 0,
  word: word === null ? null : { id: word, word, meaningVi: `nghĩa ${word}` },
});

describe("grid", () => {
  it("alternates rows of 6 and 5 and flips with the shift", () => {
    expect([colsInRow(0, 0), colsInRow(1, 0), colsInRow(0, 1)]).toEqual([6, 5, 5]);
  });
  it("places cells 64 apart, rows 56 apart, short rows indented", () => {
    expect(cellCenter({ row: 0, col: 1 }, 0)).toEqual({ x: 99, y: 127 });
    expect(cellCenter({ row: 1, col: 0 }, 0)).toEqual({ x: 67, y: 183 });
  });
});

describe("aimFromPoint", () => {
  const { x, y } = BAN_CHU.court.launcher;
  it("measures 90 degrees straight up", () => {
    expect(aimFromPoint({ x, y: y - 200 })).toBeCloseTo(90);
  });
  it("clamps to 12 and 168 degrees", () => {
    expect(aimFromPoint({ x: x + 180, y: y - 1 })).toBe(12);
    expect(aimFromPoint({ x: x - 180, y: y + 20 })).toBe(168);
  });
  it("cancels below the launcher", () => {
    expect(aimFromPoint({ x, y: 781 })).toBeNull();
  });
});

describe("traceShot", () => {
  it("stops 52 away from the bubble it hits", () => {
    const shot = traceShot([bubble(1, 0, 2)], 1, 90);
    // Odd short row 0 (shift 1): column 2 is centred at x = 195, right above the launcher.
    expect(shot.hitId).toBe(1);
    expect(shot.end.y).toBeCloseTo(127 + 52);
  });
  it("reaches the ceiling when nothing is in the way", () => {
    const shot = traceShot([], 0, 90);
    expect(shot.hitId).toBeNull();
    expect(shot.end.x).toBeCloseTo(195);
    expect(shot.end.y).toBeCloseTo(127);
  });
  it("bounces off a side wall and keeps going", () => {
    const shot = traceShot([], 0, 30);
    expect(shot.path.length).toBeGreaterThan(2);
    expect(shot.path[1]?.x).toBeCloseTo(390 - 31);
    expect(shot.end.y).toBeCloseTo(127);
    expect(shot.path.every((p) => p.x >= 31 - 1e-9 && p.x <= 359 + 1e-9)).toBe(true);
  });
});

describe("reachableWords", () => {
  it("lists words some angle can hit and skips rocks", () => {
    const words = reachableWords([bubble(1, 0, 0), bubble(2, 0, 3, null)], 0);
    expect(words.map((w) => w.word)).toEqual(["word1"]);
  });
  it("leaves out a word completely walled in", () => {
    const wall = [0, 1, 2, 3, 4].map((col) => bubble(10 + col, 1, col, null));
    const row2 = [0, 1, 2, 3, 4, 5].map((col) => bubble(20 + col, 2, col, null));
    expect(reachableWords([bubble(1, 0, 2, "hidden"), ...wall, ...row2], 0)).toEqual([]);
  });
});

describe("display helpers", () => {
  it("draws aim dots 28 units apart along the path, at most 20", () => {
    const dots = aimDots(traceShot([], 0, 90).path);
    expect(dots).toHaveLength(20);
    expect((dots[0]?.y ?? 0) - (dots[1]?.y ?? 0)).toBeCloseTo(28);
  });
  it("scales the court evenly by the tighter side", () => {
    expect(courtScale(390, 704)).toBe(1);
    expect(courtScale(390, 352)).toBe(0.5);
    expect(courtScale(195, 704)).toBe(0.5);
  });
  it("shrinks long words but never below 11 px on screen", () => {
    expect(bubbleFontSize("cat", 1)).toBe(15);
    expect(bubbleFontSize("remember", 1)).toBe(12);
    expect(bubbleFontSize("remember", 0.8) * 0.8).toBeGreaterThanOrEqual(11);
  });
});
