import { describe, expect, it } from "vitest";
import { roomViewFor } from "../../duel/registry";
import { memoryDuelViewSchema, type MemoryDuelView } from "./api";
import { MemoryStory, WORDS, testDeal } from "./test-fixtures";

const view = (s: MemoryStory, seat: 0 | 1 = 0): MemoryDuelView => memoryDuelViewSchema.strict().parse(roomViewFor(s.room, seat, s.now));

/** Scans what either seat is sent for anything of the cards at `hidden` positions. */
const expectHidden = (s: MemoryStory, hidden: number[]) => {
  for (const seat of [0, 1] as const) {
    const sent = JSON.stringify(roomViewFor(s.room, seat, s.now));
    expect(sent).not.toContain("id0");
    expect(sent).not.toContain("wordId");
    expect(sent).not.toContain("cardId");
    for (const position of hidden) {
      const card = testDeal().cards[position]!;
      expect(sent).not.toContain(`"${card.text}"`);
      expect(sent).not.toContain(card.cardId);
    }
  }
};
const all = Array.from({ length: 16 }, (_, i) => i);
const without = (...shown: number[]) => all.filter((p) => !shown.includes(p));

describe("Lật thẻ duel view", () => {
  it("sends no cards during the countdown", () => {
    const s = new MemoryStory().started();
    s.match.status = "countdown";
    expect(view(s).match).toMatchObject({ status: "countdown", cards: [], result: null });
    expectHidden(s, all);
  });

  it("sends only positions while cards are down", () => {
    const s = new MemoryStory().started();
    const match = view(s).match!;
    expect(match).toEqual({
      matchId: "m1", status: "in_progress", style: "hive", turn: 0, turnSeat: 0, phase: "turn",
      deadlineAt: new Date(s.now + 15_000).toISOString(),
      cards: all.map((position) => ({ position, state: "down" })),
      result: null,
    });
    expectHidden(s, all);
  });

  it("shows a turned card to both, and hides it again once it is turned back", () => {
    const s = new MemoryStory().started();
    s.flip(0, 0);
    expect(view(s, 1).match!.cards[0]).toEqual({ position: 0, state: "up", side: "word", text: "bread" });
    expectHidden(s, without(0));
    s.flip(0, 3);
    expect(view(s).match!.phase).toBe("show");
    expectHidden(s, without(0, 3));
    s.do({ type: "tick" }, 2_000);
    expectHidden(s, all);
    s.flip(1, 4);
    s.timeOut();
    expectHidden(s, all);
  });

  it("keeps a taken pair up, marked with who took it, and scores it", () => {
    const s = new MemoryStory().started();
    s.miss(4, 6);
    s.take(0);
    const now = view(s);
    expect(now.match!.cards.slice(0, 2)).toEqual([
      { position: 0, state: "taken", side: "word", text: "bread", takenBy: 1 },
      { position: 1, state: "taken", side: "meaning", text: "nghĩa 0", takenBy: 1 },
    ]);
    expect(now.players.map((p) => p.score)).toEqual([0, 1]);
    const sent = JSON.stringify(now);
    for (const word of WORDS.slice(1)) expect(sent).not.toContain(word);
  });

  it("sends all 8 pairs only once the match is over", () => {
    const s = new MemoryStory().started();
    s.take(0);
    s.do({ type: "leave", seat: 1 });
    const result = view(s).match!.result!;
    expect(result).toMatchObject({ winnerSeat: 0, endReason: "left", xpAwarded: 0, dailyXpToday: 0, dailyCap: 0 });
    expect(result.pairs).toEqual(WORDS.map((word, i) => ({ word, meaningVi: `nghĩa ${i}`, takenBy: i === 0 ? 0 : null })));
  });

  it("adds the XP it is given", () => {
    const s = new MemoryStory().started();
    s.flip(0, 0);
    s.do({ type: "leave", seat: 1 });
    const sent = roomViewFor(s.room, 0, s.now, { xpAwarded: 3, dailyXpToday: 7, dailyCap: 20 }) as MemoryDuelView;
    expect(sent.match!.result).toMatchObject({ xpAwarded: 3, dailyXpToday: 7, dailyCap: 20 });
  });
});
