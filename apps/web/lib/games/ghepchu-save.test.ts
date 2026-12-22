import { describe, expect, it } from "vitest";
import { buildGhepChu, createRng } from "@ielts/shared";
import { clearSavedRound, loadSavedRound, saveRound, SAVED_ROUND_MAX_AGE_MS, type SavedRound } from "./ghepchu-save";

const memoryStorage = () => {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
};

const puzzle = buildGhepChu({ id: "w0", word: "house", meaningVi: "nhà", level: "A1" }, createRng(1));
const saved: SavedRound = { round: { roundId: "r1", game: "ghepchu", puzzles: [puzzle, puzzle] }, answers: [["a"]], startedAt: 1000 };

describe("saved ghép chữ round", () => {
  it("comes back after a reload with its answers", () => {
    const storage = memoryStorage();
    saveRound(storage, saved);
    expect(loadSavedRound(storage, 2000)).toEqual(saved);
  });
  it("is gone once cleared", () => {
    const storage = memoryStorage();
    saveRound(storage, saved);
    clearSavedRound(storage);
    expect(loadSavedRound(storage, 2000)).toBeNull();
  });
  it("expires before the server would refuse the duration", () => {
    const storage = memoryStorage();
    saveRound(storage, saved);
    expect(SAVED_ROUND_MAX_AGE_MS).toBeLessThan(60 * 60 * 1000);
    expect(loadSavedRound(storage, saved.startedAt + SAVED_ROUND_MAX_AGE_MS + 1)).toBeNull();
  });
  it("ignores broken or blocked storage", () => {
    const storage = memoryStorage();
    storage.setItem("ielts:ghepchu-round", "{oops");
    expect(loadSavedRound(storage, 2000)).toBeNull();
    storage.setItem("ielts:ghepchu-round", JSON.stringify({ startedAt: 1000 }));
    expect(loadSavedRound(storage, 2000)).toBeNull();
    const blocked = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); }, removeItem: () => { throw new Error("denied"); } };
    expect(() => saveRound(blocked, saved)).not.toThrow();
    expect(() => clearSavedRound(blocked)).not.toThrow();
    expect(loadSavedRound(blocked, 2000)).toBeNull();
    expect(loadSavedRound(null, 2000)).toBeNull();
  });
});
