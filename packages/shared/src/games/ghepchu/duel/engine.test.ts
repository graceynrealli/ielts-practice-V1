import { describe, expect, it } from "vitest";
import { GHEPCHU_DUEL_RULES as RULES } from "./config";
import { nextDeadline } from "./engine";
import { closedRounds, duelScoreOf } from "./state";
import { answerOf, puzzles, Story } from "./test-fixtures";
import { viewFor } from "./view";

describe("lobby", () => {
  it("seats a second player and refuses a third", () => {
    const s = new Story();
    expect(s.do({ type: "join", userId: "ub", nickname: "B" })).toEqual({ ok: true });
    expect(s.do({ type: "join", userId: "uc", nickname: "C" })).toEqual({ ok: false, code: "ROOM_FULL" });
  });

  it("is idempotent when a seated player joins again", () => {
    const s = new Story();
    expect(s.do({ type: "join", userId: "ua", nickname: "A" })).toEqual({ ok: true });
    expect(s.room.players[1]).toBeNull();
  });

  it("starts only when the guest is ready, both are connected and the owner asks", () => {
    const s = new Story();
    s.do({ type: "join", userId: "ub", nickname: "B" });
    const start = { type: "start", seat: 0, matchId: "m1", puzzles: puzzles() } as const;
    s.do({ type: "connect", seat: 0 });
    s.do({ type: "connect", seat: 1 });
    expect(s.do(start)).toEqual({ ok: false, code: "NOT_READY" });
    s.do({ type: "ready", seat: 1, ready: true });
    expect(s.room.status).toBe("ready");
    expect(s.do({ ...start, seat: 1 })).toEqual({ ok: false, code: "NOT_OWNER" });
    expect(s.do(start)).toEqual({ ok: true });
    expect(s.room.status).toBe("in_match");
    expect(s.room.match?.status).toBe("countdown");
  });

  it("passes the room to the guest when the owner leaves, and closes an empty room", () => {
    const s = new Story().lobby();
    s.do({ type: "leave", seat: 0 });
    expect(s.room.ownerSeat).toBe(1);
    expect(s.room.status).toBe("waiting");
    s.do({ type: "leave", seat: 1 });
    expect(s.room.status).toBe("closed");
  });

  it("frees the seat of a lobby player who stays away past the grace period", () => {
    const s = new Story().lobby();
    s.do({ type: "disconnect", seat: 1 });
    s.do({ type: "tick" }, RULES.graceMs);
    expect(s.room.players[1]).toBeNull();
  });

  it("keeps the seat of someone waiting alone, say to send the link, until the room expires", () => {
    const s = new Story();
    s.do({ type: "connect", seat: 0 });
    s.do({ type: "disconnect", seat: 0 });
    s.do({ type: "tick" }, RULES.graceMs + 1);
    expect(s.room.players[0]).not.toBeNull();
    expect(nextDeadline(s.room)).toBe(s.room.expiresAt);
  });

  it("expires a room that waits too long", () => {
    const s = new Story();
    s.do({ type: "connect", seat: 0 });
    s.do({ type: "tick" }, RULES.roomTtlMs);
    expect(s.room.status).toBe("expired");
  });

  it("gives an absent owner a full grace period from the moment a friend joins", () => {
    const s = new Story();
    s.do({ type: "connect", seat: 0 });
    s.do({ type: "disconnect", seat: 0 });
    s.do({ type: "join", userId: "ub", nickname: "B" }, RULES.graceMs * 2);
    s.do({ type: "tick" }, RULES.graceMs - 1);
    expect(s.room.players[0]).not.toBeNull();
    expect(s.room.ownerSeat).toBe(0);
    s.do({ type: "tick" }, 1);
    expect(s.room.players[0]).toBeNull();
  });

  it("counts the waiting time again from a join or a ready", () => {
    const s = new Story();
    s.do({ type: "connect", seat: 0 });
    s.do({ type: "join", userId: "ub", nickname: "B" }, RULES.roomTtlMs - 1_000);
    expect(s.room.expiresAt).toBe(s.now + RULES.roomTtlMs);
    s.do({ type: "connect", seat: 1 });
    s.do({ type: "ready", seat: 1, ready: true }, 60_000);
    expect(s.room.expiresAt).toBe(s.now + RULES.roomTtlMs);
  });
});

describe("rounds", () => {
  it("opens the first word after the countdown with a 30 second deadline", () => {
    const s = new Story().started();
    expect(s.room.match).toMatchObject({ status: "in_progress", phase: "open", roundIndex: 0, phaseEndsAt: s.now + RULES.roundMs });
  });

  it("accepts one submission per word, the same actionId answering the same way", () => {
    const s = new Story().started();
    const first = s.submit(0, false, 100, "same");
    expect(first).toEqual({ ok: true });
    expect(s.submit(0, true, 0, "same")).toEqual({ ok: true });
    expect(s.submit(0, true)).toEqual({ ok: false, code: "ALREADY_SUBMITTED" });
    expect(s.room.match?.rounds[0]?.submissions[0]?.correct).toBe(false);
  });

  it("refuses an incomplete word, another round and another match", () => {
    const s = new Story().started();
    const base = { type: "submit", seat: 0, actionId: "x", matchId: "m1", roundIndex: 0, letters: answerOf(s.puzzle()) } as const;
    expect(s.do({ ...base, letters: ["a"] })).toEqual({ ok: false, code: "INCOMPLETE" });
    expect(s.do({ ...base, roundIndex: 1 })).toEqual({ ok: false, code: "WRONG_ROUND" });
    expect(s.do({ ...base, matchId: "old" })).toEqual({ ok: false, code: "WRONG_ROUND" });
  });

  it("allows the network lag after the deadline and no more", () => {
    const onTime = new Story().started();
    expect(onTime.submit(0, true, RULES.roundMs + RULES.lagMs)).toEqual({ ok: true });
    const late = new Story().started();
    expect(late.submit(0, true, RULES.roundMs + RULES.lagMs + 1)).toEqual({ ok: false, code: "TOO_LATE" });
  });

  it("reveals when both have submitted, then moves on", () => {
    const s = new Story().started();
    s.submit(0, true);
    expect(s.room.match?.phase).toBe("open");
    s.submit(1, false);
    expect(s.room.match?.phase).toBe("reveal");
    s.do({ type: "tick" }, RULES.revealMs);
    expect(s.room.match).toMatchObject({ phase: "open", roundIndex: 1 });
  });

  it("reveals when time runs out", () => {
    const s = new Story().started();
    s.do({ type: "tick" }, RULES.roundMs + RULES.lagMs);
    expect(s.room.match?.phase).toBe("reveal");
  });

  it("keeps the word open for a player who dropped, until both answer or time runs out", () => {
    const s = new Story().started();
    s.do({ type: "disconnect", seat: 1 });
    s.submit(0, true);
    expect(s.room.match?.phase).toBe("open");
    s.do({ type: "connect", seat: 1 });
    s.submit(1, true);
    expect(s.room.match?.phase).toBe("reveal");
  });
});

describe("hints", () => {
  const hint = (s: Story, actionId = s.id()) => s.do({ type: "hint", seat: 0, actionId, matchId: "m1", roundIndex: s.room.match!.roundIndex, filled: [] });

  it("opens a right letter and counts it once per actionId", () => {
    const s = new Story().started();
    expect(hint(s, "h")).toEqual({ ok: true });
    expect(hint(s, "h")).toEqual({ ok: true });
    const opened = s.room.match!.rounds[0]!.hints[0];
    expect(opened).toHaveLength(1);
    expect(s.puzzle().word[opened[0]!.position]).toBe(opened[0]!.letter);
    expect(s.room.match!.hintsLeft).toEqual([1, 2]);
  });

  it("gives two hints per match", () => {
    const s = new Story().started();
    hint(s);
    hint(s);
    expect(hint(s)).toEqual({ ok: false, code: "NO_HINTS" });
  });

  it("opens no more letters in a word than that word allows, and does not charge the refusal", () => {
    const s = new Story().lobby();
    s.do({ type: "start", seat: 0, matchId: "m1", puzzles: puzzles().map((p) => ({ ...p, maxHints: 1 })) });
    s.do({ type: "tick" }, 3_000);
    expect(hint(s)).toEqual({ ok: true });
    expect(hint(s)).toEqual({ ok: false, code: "WORD_LIMIT" });
    expect(s.room.match!.hintsLeft).toEqual([1, 2]);
  });

  it("charges a hint that has nothing safe to open, so it cannot be used to check an answer", () => {
    const s = new Story().started();
    const probe = () => s.do({ type: "hint", seat: 0, actionId: "p", matchId: "m1", roundIndex: 0, filled: answerOf(s.puzzle()) });
    expect(probe()).toEqual({ ok: false, code: "WORD_LIMIT" });
    expect(probe()).toEqual({ ok: false, code: "WORD_LIMIT" });
    expect(s.room.match!.hintsLeft).toEqual([1, 2]);
    expect(s.room.match!.rounds[0]!.hints[0]).toEqual([]);
  });
});

/** Plays every word; `rightA` / `rightB` say who gets each one, `msB` delays B. */
const play = (s: Story, rightA: boolean[], rightB: boolean[], msB = 500) => {
  rightA.forEach((a, i) => {
    s.submit(0, a, 100);
    s.submit(1, rightB[i]!, msB);
    s.do({ type: "tick" }, RULES.revealMs);
  });
};

describe("result", () => {
  it("is won by the most right words", () => {
    const s = new Story().started();
    play(s, [true, true, false], [true, false, false]);
    expect(s.room.match).toMatchObject({ status: "completed", endReason: "finished", winnerSeat: 0 });
    expect(s.room.status).toBe("waiting");
  });

  it("breaks a tie by the total time of the right words", () => {
    const s = new Story().started();
    play(s, [true, true, false], [true, true, false]);
    expect(s.room.match?.winnerSeat).toBe(0);
  });

  it("is a draw when nobody gets a word", () => {
    const s = new Story().started();
    play(s, [false, false, false], [false, false, false]);
    expect(s.room.match?.winnerSeat).toBeNull();
  });

  it("starts again only when both ask for a rematch", () => {
    const s = new Story().started(1);
    play(s, [true], [false]);
    const again = { type: "start", seat: 0, matchId: "m2", puzzles: puzzles(1) } as const;
    s.do({ type: "rematch", seat: 0 });
    expect(s.do(again)).toEqual({ ok: false, code: "NOT_READY" });
    s.do({ type: "rematch", seat: 1 });
    expect(s.do(again)).toEqual({ ok: true });
  });

  it("tells the other one that a rematch was asked for", () => {
    const s = new Story().started(1);
    play(s, [true], [false]);
    s.do({ type: "rematch", seat: 1 });
    expect(viewFor(s.room, 0, s.now).players.map((p) => p.ready)).toEqual([false, true]);
  });

  it("drops the request once a new opponent takes the other seat", () => {
    const s = new Story().started(1);
    play(s, [true], [false]);
    s.do({ type: "rematch", seat: 0 });
    s.do({ type: "leave", seat: 1 });
    s.do({ type: "join", userId: "uc", nickname: "Mầm 3333" });
    expect(s.room.players[0]).toMatchObject({ ready: false, rematch: false });
  });
});

describe("leaving and disconnecting", () => {
  it("cancels when someone leaves before any word was submitted", () => {
    const s = new Story().started();
    s.do({ type: "leave", seat: 1 });
    expect(s.room.match).toMatchObject({ status: "cancelled", endReason: "cancelled", winnerSeat: null });
  });

  it("gives the win to the player who stayed", () => {
    const s = new Story().started();
    s.submit(1, false);
    s.do({ type: "leave", seat: 1 });
    expect(s.room.match).toMatchObject({ status: "completed", endReason: "left", winnerSeat: 0 });
    expect(s.room.players[1]).toBeNull();
  });

  it("keeps the seat for 30 seconds, then gives the win to the other", () => {
    const s = new Story().started();
    s.submit(0, true);
    s.do({ type: "disconnect", seat: 0 });
    s.do({ type: "tick" }, RULES.graceMs - 1);
    expect(s.room.match?.status).toBe("in_progress");
    s.do({ type: "tick" }, 1);
    expect(s.room.match).toMatchObject({ status: "completed", endReason: "disconnect_timeout", winnerSeat: 1 });
  });

  it("lets a player come back in time", () => {
    const s = new Story().started();
    s.do({ type: "disconnect", seat: 0 });
    s.do({ type: "connect", seat: 0 }, RULES.graceMs - 1);
    s.do({ type: "tick" }, 10);
    expect(s.room.match?.status).toBe("in_progress");
  });

  it("cancels when both are away", () => {
    const s = new Story().started();
    s.submit(0, true);
    s.do({ type: "disconnect", seat: 0 });
    s.do({ type: "disconnect", seat: 1 }, 5_000);
    s.do({ type: "tick" }, RULES.graceMs);
    expect(s.room.match?.status).toBe("cancelled");
  });

  it("counts the open word the one who stayed had already answered", () => {
    const s = new Story().started();
    s.submit(1, true);
    s.submit(0, false);
    s.do({ type: "tick" }, RULES.revealMs);
    s.submit(0, true);
    s.do({ type: "leave", seat: 1 });
    expect(duelScoreOf(s.room.match!, 0)).toBe(1);
    expect(closedRounds(s.room.match!)).toBe(2);
  });

  it("does not count an open word the one who stayed had not answered", () => {
    const s = new Story().started();
    s.submit(0, true);
    s.submit(1, true);
    s.do({ type: "tick" }, RULES.revealMs);
    s.do({ type: "leave", seat: 1 });
    expect(closedRounds(s.room.match!)).toBe(1);
  });

  it("waits until both are overdue: the one back within their own time plays on and wins", () => {
    const s = new Story().started();
    s.submit(0, true);
    s.do({ type: "disconnect", seat: 0 });
    s.do({ type: "disconnect", seat: 1 }, 15_000);
    s.do({ type: "tick" }, RULES.graceMs - 15_000);
    expect(s.room.match?.status).toBe("in_progress");
    s.do({ type: "connect", seat: 1 }, 3_000);
    s.do({ type: "tick" });
    expect(s.room.match).toMatchObject({ endReason: "disconnect_timeout", winnerSeat: 1 });
  });

  it("keeps the seat of the one left alone after a match, so the code can still be sent", () => {
    const s = new Story().started();
    s.do({ type: "leave", seat: 1 });
    s.do({ type: "disconnect", seat: 0 });
    s.do({ type: "tick" }, RULES.graceMs * 2);
    expect(s.room.players[0]).not.toBeNull();
    expect(s.room.status).toBe("waiting");
    expect(nextDeadline(s.room)).toBe(s.room.expiresAt);
  });
});

describe("clock and version", () => {
  it("names the next moment something happens by itself", () => {
    const s = new Story().started();
    expect(nextDeadline(s.room)).toBe(s.now + RULES.roundMs + RULES.lagMs);
  });

  it("raises the version only when something changed", () => {
    const s = new Story().started();
    const before = s.room.version;
    s.do({ type: "tick" });
    expect(s.room.version).toBe(before);
    s.submit(0, true);
    expect(s.room.version).toBe(before + 1);
  });
});

describe("after a server restart", () => {
  it("plays on, giving both a fresh grace period to reconnect, without closing the word", () => {
    const s = new Story().started();
    s.submit(0, true);
    s.do({ type: "recover" }, 5_000);
    expect(s.room.match).toMatchObject({ status: "in_progress", phase: "open" });
    expect(s.room.players.map((p) => [p!.connected, p!.disconnectedAt])).toEqual([[false, s.now], [false, s.now]]);
  });

  it("cancels a match that was down for longer than the grace period, with no loser", () => {
    const s = new Story().started();
    s.submit(0, true);
    s.do({ type: "recover" }, RULES.roundMs + RULES.graceMs + 1);
    expect(s.room.match).toMatchObject({ status: "cancelled", winnerSeat: null, forfeitedSeat: null });
  });

  it("cancels, with no loser, when only one player finds the way back", () => {
    const s = new Story().started();
    s.submit(0, true);
    s.do({ type: "recover" });
    s.do({ type: "connect", seat: 0 });
    s.do({ type: "tick" }, RULES.graceMs);
    expect(s.room.match).toMatchObject({ status: "cancelled", winnerSeat: null, forfeitedSeat: null });
  });

  it("still counts a drop of the player's own after they came back from a restart", () => {
    const s = new Story().started();
    s.submit(0, true);
    s.do({ type: "recover" });
    s.do({ type: "connect", seat: 0 });
    s.do({ type: "connect", seat: 1 });
    s.do({ type: "disconnect", seat: 1 });
    s.do({ type: "tick" }, RULES.graceMs);
    expect(s.room.match).toMatchObject({ endReason: "disconnect_timeout", winnerSeat: 0 });
  });
});
