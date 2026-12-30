import { describe, expect, it } from "vitest";
import { wordSearchDuelViewSchema } from "./api";
import { WORDSEARCH_DUEL_RULES as RULES } from "./config";
import { Story, WHERE, dealOf } from "./test-fixtures";

/** Parsed by the strict schema, so an extra field fails. */
const view = (s: Story, seat: 0 | 1 = 0) => wordSearchDuelViewSchema.parse(s.view(seat)).match!;

describe("the Tìm từ view (AC2, AC3)", () => {
  it("shows no board and no words while counting down", () => {
    const s = new Story().countdown();
    expect(view(s)).toEqual({ matchId: "m1", status: "countdown", level: "easy", size: 8, deadlineAt: new Date(s.now + RULES.countdownMs).toISOString(), cells: [], words: [], result: null });
  });

  it("gives both players the same board, list and deadline", () => {
    const s = new Story().started();
    expect(view(s, 0)).toEqual(view(s, 1));
    expect(view(s).cells).toEqual(dealOf().cells);
    expect(view(s).deadlineAt).toBe(new Date(s.now + RULES.matchMs).toISOString());
  });

  it("lists the words at easy level without saying where they are", () => {
    const s = new Story().started();
    expect(view(s).words).toEqual([
      { index: 0, meaningVi: "nghĩa 0", length: 5, word: "bread", takenBy: null },
      { index: 1, meaningVi: "nghĩa 1", length: 5, word: "apple", takenBy: null },
      { index: 2, meaningVi: "nghĩa 2", length: 5, word: "lemon", takenBy: null },
    ]);
  });

  it("gives only the meaning, first letter and length at mid level until a word is claimed", () => {
    const s = new Story().started(dealOf("mid"));
    expect(view(s).words[0]).toEqual({ index: 0, meaningVi: "nghĩa 0", length: 5, firstLetter: "b", takenBy: null });
    for (const word of Object.keys(WHERE)) expect(JSON.stringify(s.view())).not.toContain(word);
  });

  it.each(["easy", "mid"] as const)("adds the word, who took it and the selection they made at %s level", (level) => {
    const s = new Story().started(dealOf(level));
    s.claimAt(1, WHERE["apple"]!.end, WHERE["apple"]!.start);
    expect(view(s).words[1]).toEqual({ index: 1, meaningVi: "nghĩa 1", length: 5, word: "apple", takenBy: 1, start: [5, 7], end: [1, 7] });
    expect(view(s).words[0]).not.toHaveProperty("start");
  });

  it("sends every word and its place once the match is over", () => {
    const s = new Story().started(dealOf("mid"));
    s.claimAt(1, WHERE["apple"]!.end, WHERE["apple"]!.start);
    expect(view(s).result).toBeNull();
    s.do({ type: "tick" }, RULES.matchMs + RULES.lagMs);
    const xp = { xpAwarded: 1, dailyXpToday: 4, dailyCap: 20 };
    expect(s.view(1, xp).match!.result).toEqual({
      winnerSeat: 1,
      endReason: "finished",
      ...xp,
      words: [
        { word: "bread", meaningVi: "nghĩa 0", takenBy: null, ...WHERE["bread"] },
        { word: "apple", meaningVi: "nghĩa 1", takenBy: 1, start: [5, 7], end: [1, 7] },
        { word: "lemon", meaningVi: "nghĩa 2", takenBy: null, ...WHERE["lemon"] },
      ],
    });
    expect(view(s).result).toMatchObject({ xpAwarded: 0, dailyCap: 0 });
  });

  it("reveals nothing of a match cancelled before the board was shown", () => {
    const s = new Story().countdown();
    s.do({ type: "leave", seat: 0 });
    expect(view(s, 1)).toMatchObject({ status: "cancelled", cells: [], words: [], result: { endReason: "cancelled", words: [] } });
  });
});
