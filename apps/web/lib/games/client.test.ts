import { afterEach, describe, expect, it, vi } from "vitest";
import { getTopics, startErrorText, startRound } from "./client";

const answer = (body: unknown): void => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })));
};

afterEach(() => vi.unstubAllGlobals());

describe("startRound", () => {
  it("returns a memory round with boards", async () => {
    answer({ roundId: "r", game: "memory", style: "cards", boards: [[]] });
    await expect(startRound("memory")).resolves.toMatchObject({ roundId: "r" });
  });
  it("says the game is updating when the API is still the one without boards", async () => {
    answer({ roundId: "r", game: "memory", cards: [] });
    const error = await startRound("memory").catch((e: unknown) => e);
    expect(startErrorText(error)).toBe("Game đang được cập nhật. Bạn thử lại sau ít phút nhé.");
  });
});

describe("Tìm từ", () => {
  const grid = { level: "mid", size: 9, cells: [], words: ["cat"], entries: [] };

  it("sends the level and topic when dealing", async () => {
    answer({ roundId: "r", game: "wordsearch", grid });
    await startRound("wordsearch", { level: "mid", topic: "food" });
    expect(vi.mocked(fetch).mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ game: "wordsearch", level: "mid", topic: "food" }));
  });

  it("says the game is updating when the API sends no entries", async () => {
    answer({ roundId: "r", game: "wordsearch", grid: { size: 10, cells: [], words: ["cat"] } });
    const error = await startRound("wordsearch", { level: "easy" }).catch((e: unknown) => e);
    expect(startErrorText(error)).toBe("Game đang được cập nhật. Bạn thử lại sau ít phút nhé.");
  });

  it("reads the topics", async () => {
    answer({ topics: [{ key: "food", count: 12 }] });
    await expect(getTopics()).resolves.toEqual([{ key: "food", count: 12 }]);
  });
});
