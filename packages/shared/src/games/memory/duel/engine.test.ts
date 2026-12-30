import { describe, expect, it } from "vitest";
import { nextRoomDeadline } from "../../duel/registry";
import { memoryDuelRules } from "./rules";
import { MemoryStory, testDeal } from "./test-fixtures";

const OK = { ok: true };
const refusal = (code: string) => ({ ok: false, code });
const story = () => new MemoryStory().started();

/** A refused or repeated move must leave the whole room as it was. */
const unchanged = (s: MemoryStory, move: () => unknown) => {
  const before = JSON.stringify(s.room);
  const ack = move();
  expect(JSON.stringify(s.room)).toBe(before);
  return ack;
};

describe("Lật thẻ duel turns", () => {
  it("opens with the dealt first seat and a 15 second turn", () => {
    for (const firstSeat of [0, 1] as const) {
      const s = new MemoryStory().started(testDeal(firstSeat));
      expect(s.match).toMatchObject({ status: "in_progress", turn: 0, turnSeat: firstSeat, phase: "turn", style: "hive", phaseEndsAt: s.now + 15_000 });
      expect(nextRoomDeadline(s.room)).toBe(s.now + 16_000);
    }
  });

  it("refuses to start on anything but 16 cards", () => {
    const s = new MemoryStory();
    const deal = testDeal();
    s.started({ ...deal, cards: deal.cards.slice(2) });
    expect(s.room.match).toBeNull();
  });

  it("gives the pair, the turn and a fresh clock to whoever matches", () => {
    const s = story();
    expect(s.flip(0, 0, {}, 4_000)).toEqual(OK);
    expect(s.match).toMatchObject({ turn: 0, turnSeat: 0, open: [0] });
    expect(s.flip(0, 1, {}, 4_000)).toEqual(OK);
    expect(s.match).toMatchObject({ turn: 1, turnSeat: 0, phase: "turn", open: [], phaseEndsAt: s.now + 15_000 });
    expect([0, 1].map((p) => s.match.cards[p]!.takenBy)).toEqual([0, 0]);
    expect(memoryDuelRules.scoreOf(s.match, 0)).toBe(1);
    expect(memoryDuelRules.scoreOf(s.match, 1)).toBe(0);
  });

  it("shows a wrong pair for 2 seconds, then turns it down and passes the turn", () => {
    const s = story();
    s.flip(0, 0);
    expect(s.flip(0, 2, {}, 1_000)).toEqual(OK);
    expect(s.match).toMatchObject({ phase: "show", turn: 0, turnSeat: 0, open: [0, 2], phaseEndsAt: s.now + 2_000 });
    expect(nextRoomDeadline(s.room)).toBe(s.now + 2_000);
    s.do({ type: "tick" }, 1_999);
    expect(s.match.phase).toBe("show");
    s.do({ type: "tick" }, 1);
    expect(s.match).toMatchObject({ phase: "turn", turn: 1, turnSeat: 1, open: [], phaseEndsAt: s.now + 15_000 });
  });

  it("does not count two words or two meanings as a pair", () => {
    const s = story();
    s.flip(0, 0);
    s.flip(0, 2);
    expect(s.match.phase).toBe("show");
  });

  it("closes a half-made move when the time and the lag allowance are up", () => {
    const s = story();
    s.flip(0, 0);
    s.do({ type: "tick" }, 15_999);
    expect(s.match).toMatchObject({ turn: 0, turnSeat: 0, open: [0] });
    s.do({ type: "tick" }, 1);
    expect(s.match).toMatchObject({ turn: 1, turnSeat: 1, open: [], phaseEndsAt: s.now + 15_000 });
  });

  it("accepts a flip up to a second late and no later", () => {
    const s = story();
    expect(s.flip(0, 0, {}, 16_000 - 1)).toEqual(OK);
    const late = new MemoryStory().started();
    const turn = late.match.turn;
    // The server does what is due before a move, so the turn has passed on by then.
    late.do({ type: "tick" }, 16_001);
    expect(late.flip(0, 0, { turn })).toEqual(refusal("TOO_LATE"));
    expect(late.match).toMatchObject({ turn: 1, turnSeat: 1, open: [] });
    expect(late.match.cards[0]!.takenBy).toBeNull();
    expect(late.match.seen).toEqual([]);
  });

  it("refuses a late flip even when the timer has not run", () => {
    const s = story();
    expect(memoryDuelRules.act(s.match, 0, { actionId: "x", matchId: "m1", turn: 0, position: 0 }, s.match.phaseEndsAt + 1_001)).toEqual(refusal("TOO_LATE"));
  });
});

describe("Lật thẻ duel refusals", () => {
  it("refuses the player whose turn it is not", () => {
    const s = story();
    expect(unchanged(s, () => s.flip(1, 0))).toEqual(refusal("NOT_YOUR_TURN"));
  });

  it("refuses a card already up, a third card, and a taken card", () => {
    const s = story();
    s.flip(0, 0);
    expect(unchanged(s, () => s.flip(0, 0))).toEqual(refusal("CARD_UNAVAILABLE"));
    s.flip(0, 2);
    expect(unchanged(s, () => s.flip(0, 4))).toEqual(refusal("CARD_UNAVAILABLE"));
    const t = story();
    t.take(0);
    expect(unchanged(t, () => t.flip(0, 1))).toEqual(refusal("CARD_UNAVAILABLE"));
  });

  it("refuses a move of another turn or match, and one during the countdown", () => {
    const s = story();
    expect(unchanged(s, () => s.flip(0, 0, { turn: 1 }))).toEqual(refusal("WRONG_ROUND"));
    expect(unchanged(s, () => s.flip(0, 0, { matchId: "old" }))).toEqual(refusal("WRONG_ROUND"));
    s.take(0);
    expect(unchanged(s, () => s.flip(0, 2, { turn: 0 }))).toEqual(refusal("WRONG_ROUND"));
    const early = new MemoryStory();
    early.started();
    early.match.status = "countdown";
    expect(memoryDuelRules.act(early.match, 0, { actionId: "x", matchId: "m1", turn: 0, position: 0 }, early.now)).toEqual(refusal("WRONG_ROUND"));
  });

  it("counts a resent action once", () => {
    const s = story();
    expect(s.flip(0, 0, { actionId: "same" })).toEqual(OK);
    expect(unchanged(s, () => s.flip(0, 0, { actionId: "same" }))).toEqual(OK);
    s.flip(0, 1, { actionId: "second" });
    expect(unchanged(s, () => s.flip(0, 1, { actionId: "second", turn: 0 }))).toEqual(OK);
    // The other seat's ids are its own.
    s.timeOut();
    expect(unchanged(s, () => s.flip(1, 1, { actionId: "same" }))).toEqual(refusal("CARD_UNAVAILABLE"));
  });
});

describe("Lật thẻ duel ending", () => {
  const finishBy = (s: MemoryStory) => {
    const due = nextRoomDeadline(s.room)!;
    expect(due).toBeLessThanOrEqual(s.now);
    s.do({ type: "tick" });
  };

  it("plays all 8 pairs even once one side has 5, and the most pairs wins", () => {
    const s = story();
    for (let i = 0; i < 5; i += 1) s.take(i);
    expect(s.match.status).toBe("in_progress");
    s.miss(10, 12);
    for (let i = 5; i < 8; i += 1) s.take(i);
    finishBy(s);
    expect(s.match).toMatchObject({ status: "completed", endReason: "finished", winnerSeat: 0 });
    expect([0, 1].map((seat) => memoryDuelRules.scoreOf(s.match, seat as 0 | 1))).toEqual([5, 3]);
    expect(s.room.status).toBe("waiting");
  });

  it("calls 4-4 a draw", () => {
    const s = story();
    for (let i = 0; i < 4; i += 1) s.take(i);
    s.miss(8, 10);
    for (let i = 4; i < 8; i += 1) s.take(i);
    finishBy(s);
    expect(s.match).toMatchObject({ status: "completed", endReason: "finished", winnerSeat: null });
  });

  it("cannot be left as a loss once the last pair is taken", () => {
    const s = story();
    for (let i = 0; i < 8; i += 1) s.take(i);
    s.do({ type: "tick" });
    s.do({ type: "leave", seat: 0 });
    expect(s.match).toMatchObject({ endReason: "finished", winnerSeat: 0 });
  });

  it("cancels after 6 turns in a row without a flip when no pair was found", () => {
    const s = story();
    for (let i = 0; i < 5; i += 1) s.timeOut();
    expect(s.match).toMatchObject({ status: "in_progress", turn: 5 });
    s.timeOut();
    expect(s.match).toMatchObject({ status: "cancelled", endReason: "cancelled", winnerSeat: null });
  });

  it("finishes on the pairs taken when 6 idle turns follow", () => {
    const s = story();
    s.take(0);
    for (let i = 0; i < 6; i += 1) s.timeOut();
    expect(s.match).toMatchObject({ status: "completed", endReason: "finished", winnerSeat: 0 });
  });

  it("counts idle turns again from zero after any flip", () => {
    const s = story();
    for (let i = 0; i < 5; i += 1) s.timeOut();
    s.flip(s.match.turnSeat, 0);
    // The turn with the flip is not an idle one.
    s.timeOut();
    for (let i = 0; i < 5; i += 1) s.timeOut();
    expect(s.match.status).toBe("in_progress");
    s.timeOut();
    expect(s.match.status).toBe("cancelled");
  });

  it("cancels when someone leaves before any card was turned, and gives it away after", () => {
    const s = story();
    s.timeOut();
    s.do({ type: "leave", seat: 0 });
    expect(s.match).toMatchObject({ status: "cancelled", winnerSeat: null });
    const t = story();
    t.flip(0, 0);
    t.do({ type: "leave", seat: 0 });
    expect(t.match).toMatchObject({ status: "completed", endReason: "left", winnerSeat: 1, forfeitedSeat: 0 });
  });

  it("answers a flip on a finished match with TOO_LATE, and the last accepted one with ok", () => {
    const s = story();
    for (let i = 0; i < 7; i += 1) s.take(i);
    s.flip(0, 14);
    s.flip(0, 15, { actionId: "last" });
    s.do({ type: "tick" });
    expect(unchanged(s, () => s.flip(0, 15, { actionId: "last", turn: 7 }))).toEqual(OK);
    expect(unchanged(s, () => s.flip(0, 15))).toEqual(refusal("TOO_LATE"));
  });

  it("records the words with a card turned, as met and never as learned", () => {
    const s = story();
    s.take(0);
    s.flip(0, 2);
    s.flip(0, 5);
    s.do({ type: "tick" }, 2_000);
    const record = memoryDuelRules.record(s.match);
    expect(record.words).toEqual([
      { wordId: "id0", correct: [true, false] },
      { wordId: "id1", correct: [false, false] },
      { wordId: "id2", correct: [false, false] },
    ]);
    expect(record.seats).toEqual([
      { score: 1, seen: ["id0", "id1", "id2"], learned: [] },
      { score: 0, seen: ["id0", "id1", "id2"], learned: [] },
    ]);
    expect(memoryDuelRules.xpPerPoint).toBe(1);
  });
});
