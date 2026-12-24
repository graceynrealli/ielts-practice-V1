import { describe, expect, it } from "vitest";
import { createRng } from "../core";
import { BAN_CHU } from "./config";
import { createBanChuGame, startShot } from "./engine";
import { aimKey, banChuRecord, flightPoint, squeezeToBubble, stepBanChu } from "./play";
import { banChuXpText } from "./text";

const words = Array.from({ length: 80 }, (_, i) => ({ id: `w${i}`, word: `w${"abcdefghij"[Math.floor(i / 10)]}${"abcdefghij"[i % 10]}`, meaningVi: `nghĩa ${i}` }));
const game = () => createBanChuGame(words, createRng(1));

describe("flightPoint", () => {
  const path = [{ x: 0, y: 0 }, { x: 30, y: 40 }, { x: 30, y: 140 }];
  it("walks the path by distance, bounces included", () => {
    expect(flightPoint(path, 25)).toEqual({ point: { x: 15, y: 20 }, done: false });
    expect(flightPoint(path, 60)).toEqual({ point: { x: 30, y: 50 }, done: false });
  });
  it("stops at the end", () => {
    expect(flightPoint(path, 999)).toEqual({ point: { x: 30, y: 140 }, done: true });
  });
});

describe("stepBanChu", () => {
  it("runs the clock and brings the ceiling down when due", () => {
    const { state, events } = stepBanChu(game(), BAN_CHU.pace.startMs, createRng(2));
    expect(state.elapsedMs).toBe(BAN_CHU.pace.startMs);
    expect(events.map((e) => e.type)).toContain("rowPushed");
    expect(state.nextRowMs).toBe(BAN_CHU.pace.startMs);
  });
  it("keeps the row waiting while a shot is in the air", () => {
    const { events } = stepBanChu(startShot(game(), 90), BAN_CHU.pace.startMs, createRng(2));
    expect(events).toEqual([]);
  });
});

describe("aimKey", () => {
  it("turns, fires, swaps and pauses (AC42)", () => {
    expect(aimKey("ArrowLeft", false, 90)).toEqual({ type: "aim", angle: 92 });
    expect(aimKey("ArrowRight", true, 90)).toEqual({ type: "aim", angle: 80 });
    expect(aimKey("ArrowLeft", true, 165)).toEqual({ type: "aim", angle: 168 });
    expect(aimKey(" ", false, 90)).toEqual({ type: "fire" });
    expect(aimKey("Enter", false, 90)).toEqual({ type: "fire" });
    expect(aimKey("X", false, 90)).toEqual({ type: "swap" });
    expect(aimKey("Escape", false, 90)).toEqual({ type: "pause" });
    expect(aimKey("a", false, 90)).toBeNull();
  });
});

describe("banChuXpText", () => {
  const base = { roundId: "r", wordsCounted: 5, xpEarned: 5, xpAwarded: 5, xpMaxPerRound: 8, dailyXpToday: 9, dailyCap: 20 };
  it("says what was earned, capped or refused", () => {
    expect(banChuXpText(base)).toBe("+5 XP (9/20 hôm nay)");
    expect(banChuXpText({ ...base, xpAwarded: 0 })).toBe("+0 XP. Hôm nay bạn đã đạt trần XP từ game.");
    expect(banChuXpText({ ...base, reason: "too_fast" })).toBe("+5 XP (9/20 hôm nay). Một số từ bắn quá nhanh nên chưa được tính.");
  });
});

describe("squeezeToBubble", () => {
  it("narrows only words that are too wide", () => {
    expect(squeezeToBubble(40, 56)).toBe(1);
    expect(squeezeToBubble(70, 56)).toBe(0.8);
  });
});

describe("banChuRecord", () => {
  it("keeps the best score and says when it is beaten", () => {
    expect(banChuRecord("120", 90)).toEqual({ best: 120, isNew: false });
    expect(banChuRecord("120", 130)).toEqual({ best: 130, isNew: true });
  });
  it("starts from nothing and never calls zero a record", () => {
    expect(banChuRecord(null, 40)).toEqual({ best: 40, isNew: true });
    expect(banChuRecord("rác", 0)).toEqual({ best: 0, isNew: false });
  });
});
