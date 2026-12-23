import { afterEach, describe, expect, it, vi } from "vitest";
import { startErrorText, startRound } from "./client";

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
