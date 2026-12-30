import { describe, expect, it } from "vitest";
import { DUEL_GAME_RULES, nextRoomDeadline } from "../../duel/registry";
import { WORDSEARCH_DUEL_RULES as RULES } from "./config";
import { Story, WHERE, dealOf } from "./test-fixtures";

const rules = DUEL_GAME_RULES.wordsearch;
const match = (s: Story) => s.room.match!;
const scores = (s: Story) => s.view().players.map((p) => p.score);

describe("a Tìm từ match", () => {
  it("counts down, then runs for 120 seconds", () => {
    const s = new Story().countdown();
    expect(match(s).status).toBe("countdown");
    expect(s.claim(0, "bread")).toEqual({ ok: false, code: "WRONG_ROUND" });
    s.do({ type: "tick" }, RULES.countdownMs);
    expect(match(s).status).toBe("in_progress");
    expect(match(s).phaseEndsAt).toBe(s.now + RULES.matchMs);
  });

  it("refuses to start on a board with too few words", () => {
    const s = new Story();
    s.do({ type: "join", userId: "ub", nickname: "B" });
    for (const seat of [0, 1] as const) s.do({ type: "connect", seat });
    s.do({ type: "ready", seat: 1, ready: true });
    const deal = dealOf();
    expect(s.do({ type: "start", seat: 0, matchId: "m1", deal: { ...deal, words: deal.words.slice(0, 2) } })).toEqual({ ok: false, code: "INVALID" });
  });
});

describe("claims (AC4, AC5)", () => {
  it("gives the word to whoever's selection arrives first, read either way", () => {
    const s = new Story().started();
    expect(s.claimAt(1, WHERE["apple"]!.end, WHERE["apple"]!.start)).toEqual({ ok: true });
    expect(s.claim(0, "apple")).toEqual({ ok: false, code: "WORD_TAKEN" });
    expect(s.claim(1, "apple")).toEqual({ ok: false, code: "WORD_TAKEN" });
    expect(scores(s)).toEqual([0, 1]);
  });

  it.each([
    ["not a straight line", [0, 0], [1, 2]],
    ["off the board", [0, 6], [0, 8]],
    ["part of a word", [0, 0], [0, 3]],
    ["a single cell", [0, 0], [0, 0]],
    ["no word", [7, 0], [7, 4]],
  ] as const)("refuses %s without changing anything", (_name, start, end) => {
    const s = new Story().started();
    const before = s.room;
    expect(s.claimAt(0, [...start], [...end])).toEqual({ ok: false, code: "NO_WORD" });
    expect(s.room).toBe(before);
  });

  it("refuses another match's id", () => {
    const s = new Story().started();
    expect(s.claimAt(0, [0, 0], [0, 4], { matchId: "old" })).toEqual({ ok: false, code: "WRONG_ROUND" });
  });

  it("answers ok to a resent claim without counting it again, also after the end", () => {
    const s = new Story().started();
    const id = "11111111-1111-4111-8111-111111111111";
    expect(s.claimAt(0, [0, 0], [0, 4], { actionId: id })).toEqual({ ok: true });
    const before = s.room;
    expect(s.claimAt(0, [0, 0], [0, 4], { actionId: id })).toEqual({ ok: true });
    expect(s.room).toBe(before);
    // The other player's claim is their own, whatever id it carries.
    expect(s.claimAt(1, [0, 0], [0, 4], { actionId: id })).toEqual({ ok: false, code: "WORD_TAKEN" });
    s.do({ type: "tick" }, RULES.matchMs + RULES.lagMs);
    expect(s.claimAt(0, [0, 0], [0, 4], { actionId: id })).toEqual({ ok: true });
    expect(scores(s)).toEqual([1, 0]);
  });

  it("allows one second of network delay after the deadline", () => {
    const s = new Story().started();
    expect(s.claim(0, "bread", RULES.matchMs + RULES.lagMs - 1)).toEqual({ ok: true });
    // As on the server, the timer runs before the message is applied.
    s.do({ type: "tick" }, 1);
    expect(s.claim(0, "apple")).toEqual({ ok: false, code: "TOO_LATE" });
    expect(match(s).status).toBe("completed");
    expect(scores(s)).toEqual([1, 0]);
  });

  it("refuses a late claim even before the timer has run", () => {
    const s = new Story().started();
    const room = s.room.match!;
    const action = { actionId: "a", matchId: "m1", ...WHERE["bread"]! };
    expect(rules.act(room, 0, action, room.phaseEndsAt + RULES.lagMs + 1)).toEqual({ ok: false, code: "TOO_LATE" });
  });
});

describe("the end (AC6)", () => {
  const timeUp = (s: Story) => s.do({ type: "tick" }, RULES.matchMs + RULES.lagMs);

  it("comes at 120 seconds plus the grace, and is a draw at 0-0", () => {
    const s = new Story().started();
    expect(rules.nextDeadline(match(s))).toBe(s.now + RULES.matchMs + RULES.lagMs);
    s.do({ type: "tick" }, RULES.matchMs);
    expect(match(s).status).toBe("in_progress");
    s.do({ type: "tick" }, RULES.lagMs);
    expect(match(s)).toMatchObject({ status: "completed", endReason: "finished", winnerSeat: null });
  });

  it("comes at once when every word is claimed", () => {
    const s = new Story().started();
    s.claim(1, "bread", 1_000);
    s.claim(1, "apple", 1_000);
    s.claim(0, "lemon", 1_000);
    expect(rules.nextDeadline(match(s))).toBe(s.now);
    s.do({ type: "tick" });
    expect(match(s)).toMatchObject({ status: "completed", endReason: "finished", winnerSeat: 1 });
  });

  it("gives more words the win", () => {
    const s = new Story().started();
    s.claim(1, "bread");
    s.claim(0, "apple", 10);
    s.claim(0, "lemon", 10);
    s.do({ type: "tick" });
    expect(match(s).winnerSeat).toBe(0);
  });

  it.each([[0, 1], [1, 0]] as const)("on equal words gives seat %i the win for reaching that number first", (first, second) => {
    const s = new Story().started();
    s.claim(first, "bread", 1_000);
    s.claim(second, "apple", 1_000);
    timeUp(s);
    expect(match(s).winnerSeat).toBe(first);
  });

  it("breaks a tie within one millisecond by the order of arrival", () => {
    const s = new Story().started();
    s.claim(1, "bread");
    s.claim(0, "apple");
    timeUp(s);
    expect(match(s).winnerSeat).toBe(1);
  });
});

describe("leaving (AC8)", () => {
  it("cancels while nothing is claimed", () => {
    const s = new Story().started();
    s.do({ type: "leave", seat: 0 });
    expect(match(s)).toMatchObject({ status: "cancelled", winnerSeat: null });
  });

  it("is a loss once a word is claimed, whoever claimed it", () => {
    const s = new Story().started();
    s.claim(0, "bread");
    s.do({ type: "leave", seat: 0 });
    expect(match(s)).toMatchObject({ status: "completed", endReason: "left", winnerSeat: 1, forfeitedSeat: 0 });
  });

  it("gives the match to the one who stayed after 30 seconds away", () => {
    const s = new Story().started();
    s.claim(1, "bread");
    s.do({ type: "disconnect", seat: 1 });
    s.do({ type: "tick" }, RULES.graceMs);
    expect(match(s)).toMatchObject({ endReason: "disconnect_timeout", winnerSeat: 0 });
  });

  // Grace runs out after the 120 seconds but before the extra second for late claims is over.
  it.each([1, 500, RULES.lagMs - 1, RULES.lagMs, 5_000])("leaves the match to the clock when the grace ends %i ms after the deadline", (after) => {
    const s = new Story().started();
    const deadline = match(s).phaseEndsAt;
    s.claim(1, "bread");
    s.do({ type: "disconnect", seat: 1 }, deadline + after - RULES.graceMs - s.now);
    expect(nextRoomDeadline(s.room)).toBe(deadline + RULES.lagMs);
    s.do({ type: "tick" }, deadline + after - s.now);
    // The timer may also run late, after both moments have passed.
    s.do({ type: "tick" }, Math.max(0, deadline + RULES.lagMs - s.now));
    expect(match(s)).toMatchObject({ status: "completed", endReason: "finished", winnerSeat: 1, forfeitedSeat: null });
  });

  it("still gives up a grace that ran out before the deadline, however late the timer is", () => {
    const s = new Story().started();
    const deadline = match(s).phaseEndsAt;
    s.claim(1, "bread");
    s.do({ type: "disconnect", seat: 1 }, deadline - 1 - RULES.graceMs - s.now);
    expect(nextRoomDeadline(s.room)).toBe(deadline - 1);
    s.do({ type: "tick" }, deadline + 5_000 - s.now);
    expect(match(s)).toMatchObject({ endReason: "disconnect_timeout", winnerSeat: 0, forfeitedSeat: 1 });
  });

  it("scores the match normally when time ends within the grace", () => {
    const s = new Story().started();
    s.claim(1, "bread");
    s.do({ type: "disconnect", seat: 1 }, RULES.matchMs - 5_000);
    s.do({ type: "tick" }, 5_000 + RULES.lagMs);
    expect(match(s)).toMatchObject({ endReason: "finished", winnerSeat: 1 });
  });
});

describe("what is left behind", () => {
  it("marks every word of the board as seen by both and learns none", () => {
    const s = new Story().started();
    s.claim(1, "apple");
    s.do({ type: "tick" }, RULES.matchMs + RULES.lagMs);
    const seen = ["w0", "w1", "w2"];
    expect(rules.record(match(s))).toEqual({
      words: [
        { wordId: "w0", correct: [false, false] },
        { wordId: "w1", correct: [false, true] },
        { wordId: "w2", correct: [false, false] },
      ],
      seats: [{ score: 0, seen, learned: [] }, { score: 1, seen, learned: [] }],
    });
    expect(rules.xpPerPoint).toBe(RULES.xpPerWord);
  });

  it("records nothing of a board that was never shown", () => {
    const s = new Story().countdown();
    s.do({ type: "leave", seat: 0 });
    expect(rules.record(match(s))).toEqual({ words: [], seats: [{ score: 0, seen: [], learned: [] }, { score: 0, seen: [], learned: [] }] });
  });
});
